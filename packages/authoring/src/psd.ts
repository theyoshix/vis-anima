/**
 * PSD import: decodes a layered PSD file into a plain layer tree, then turns
 * that tree into a {@link Model} with one auto-meshed art mesh per layer,
 * one part per group, and the layer pixels packed into texture atlases.
 *
 * The two halves are separate so the Studio (or a test) can build a model
 * from layers it already has in memory: {@link decodePsd} reads the file,
 * {@link layersToModel} does the rest, and {@link importPsd} runs both and
 * optionally encodes the atlas pages.
 *
 * @module
 */
import { initializeCanvas, readPsd, type Layer as PsdLayer, type LayerMaskData } from 'ag-psd';
import {
  MODEL_FORMAT_VERSION,
  type ArtMesh,
  type BlendMode,
  type Id,
  type Model,
  type Part,
} from '@vis-anima/core';
import { atlasUvs, buildAtlas, nextPowerOfTwo, type PackOptions } from './atlas.js';
import { autoMesh, quadMesh, type AutoMeshOptions, type MeshGeometry } from './automesh.js';
import {
  contentBounds,
  cropImage,
  toRgbaImage,
  type ImageEncoder,
  type RgbaImage,
} from './image.js';

/** A layer with pixels. */
export interface ImageLayer {
  /** Discriminator. */
  kind: 'image';
  /** Layer name. */
  name: string;
  /** Layer pixels, already multiplied by any layer mask. */
  image: RgbaImage;
  /** Left edge of `image` in document pixels. */
  left: number;
  /** Top edge of `image` in document pixels. */
  top: number;
  /** Opacity from 0 to 1 (layer opacity times fill opacity). */
  opacity: number;
  /** False when the layer is hidden. */
  visible: boolean;
  /** Blend mode name as the PSD stores it, such as `normal` or `multiply`. */
  blendMode: string;
  /** True when the layer is clipped to the nearest unclipped layer below it. */
  clipping: boolean;
}

/** A layer group. */
export interface GroupLayer {
  /** Discriminator. */
  kind: 'group';
  /** Group name. */
  name: string;
  /** Opacity from 0 to 1. */
  opacity: number;
  /** False when the group is hidden. */
  visible: boolean;
  /** Blend mode name as the PSD stores it, usually `pass through`. */
  blendMode: string;
  /** Contents, bottom to top. */
  children: LayerNode[];
}

/** Either kind of layer. */
export type LayerNode = ImageLayer | GroupLayer;

/** A decoded layered document. */
export interface LayerDocument {
  /** Document width in pixels. */
  width: number;
  /** Document height in pixels. */
  height: number;
  /** Top-level layers, bottom to top. */
  children: LayerNode[];
}

/** Whether the ag-psd pixel hooks have been installed. */
let canvasHooksInstalled = false;

/** Constructor shape of `OffscreenCanvas`, looked up at run time. */
type CanvasConstructor = new (width: number, height: number) => unknown;

/**
 * Points ag-psd at plain pixel buffers instead of DOM canvases, so layer
 * pixels decode in workers, Node and tests. Canvases (needed only for rare
 * features such as thumbnails) use `OffscreenCanvas` where it exists.
 * Called automatically by {@link decodePsd}.
 */
export function installPsdPixelHooks(): void {
  if (canvasHooksInstalled) return;
  canvasHooksInstalled = true;
  initializeCanvas(
    (width, height) => {
      const Offscreen = (globalThis as Record<string, unknown>)['OffscreenCanvas'] as
        CanvasConstructor | undefined;
      if (!Offscreen)
        throw new Error('This PSD feature needs a canvas, which is not available here');
      return new Offscreen(width, height) as never;
    },
    (width, height) =>
      ({
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
        colorSpace: 'srgb',
      }) as never,
  );
}

/**
 * Reads a PSD file into a layer tree of 8-bit RGBA images. Layer masks are
 * applied to the pixels.
 *
 * @param bytes - The PSD file.
 * @returns The document.
 */
export function decodePsd(bytes: ArrayBuffer | Uint8Array): LayerDocument {
  installPsdPixelHooks();
  const psd = readPsd(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), {
    useImageData: true,
    skipCompositeImageData: true,
    skipThumbnail: true,
    skipLinkedFilesData: true,
  });
  return {
    width: psd.width,
    height: psd.height,
    children: (psd.children ?? []).map(convertPsdLayer),
  };
}

/**
 * Converts one ag-psd layer (and its children) to a {@link LayerNode}.
 *
 * @param layer - The ag-psd layer.
 * @returns The converted layer.
 */
export function convertPsdLayer(layer: PsdLayer): LayerNode {
  const name = layer.name ?? '';
  const visible = !layer.hidden;
  const blendMode = layer.blendMode ?? 'normal';
  if (layer.children) {
    return {
      kind: 'group',
      name,
      opacity: layer.opacity ?? 1,
      visible,
      blendMode,
      children: layer.children.map(convertPsdLayer),
    };
  }
  const left = layer.left ?? 0;
  const top = layer.top ?? 0;
  const image = layer.imageData
    ? toRgbaImage(layer.imageData)
    : { width: 0, height: 0, data: new Uint8ClampedArray() };
  if (layer.mask && !layer.mask.disabled) applyLayerMask(image, left, top, layer.mask);
  return {
    kind: 'image',
    name,
    image,
    left,
    top,
    opacity: (layer.opacity ?? 1) * (layer.fillOpacity ?? 1),
    visible,
    blendMode,
    clipping: layer.clipping ?? false,
  };
}

/**
 * Multiplies an image's alpha by a layer mask.
 *
 * @param image - Layer pixels; modified in place.
 * @param left - Layer left edge in document pixels.
 * @param top - Layer top edge in document pixels.
 * @param mask - The mask. Outside its rectangle its `defaultColor` applies.
 */
export function applyLayerMask(
  image: RgbaImage,
  left: number,
  top: number,
  mask: LayerMaskData,
): void {
  const outside = (mask.defaultColor ?? 0) / 255;
  const data = mask.imageData ? toRgbaImage(mask.imageData) : null;
  const mLeft = mask.left ?? 0;
  const mTop = mask.top ?? 0;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const mx = left + x - mLeft;
      const my = top + y - mTop;
      let m = outside;
      if (data && mx >= 0 && my >= 0 && mx < data.width && my < data.height) {
        m = (data.data[(my * data.width + mx) * 4] ?? 0) / 255;
      }
      const a = (y * image.width + x) * 4 + 3;
      image.data[a] = Math.round((image.data[a] ?? 0) * m);
    }
  }
}

/**
 * The largest atlas page an import makes on its own: big enough for layers of
 * tall full-body art, and supported by practically every WebGL2 device.
 */
export const LARGEST_ATLAS_PAGE = 4096;

/** Options for {@link layersToModel} and {@link importPsd}. */
export interface PsdImportOptions {
  /** Auto-mesh settings for every layer. */
  mesh?: AutoMeshOptions;
  /**
   * Atlas settings. Padding defaults to 4 and is raised if needed to stay above the mesh margin.
   * The page size defaults to 2048, grown (up to {@link LARGEST_ATLAS_PAGE}) when a layer is
   * bigger than that.
   */
  atlas?: PackOptions;
  /** Document pixels per model unit. Defaults to 1. The model origin is the document centre. */
  pixelsPerUnit?: number;
  /** Skip hidden layers instead of importing them as hidden meshes. Defaults to false. */
  skipHidden?: boolean;
  /** Path for atlas page `index`. Defaults to `textures/texture_00.png` and so on. */
  texturePath?: (index: number) => string;
}

/** One atlas page of an imported model. */
export interface ModelTexture {
  /** Path stored in {@link Model.textures}. */
  path: string;
  /** Page pixels. */
  image: RgbaImage;
  /** Encoded file, present when an encoder was supplied. */
  data?: Uint8Array;
}

/** Result of {@link layersToModel} and {@link importPsd}. */
export interface PsdImportResult {
  /** The model: one art mesh per layer, one part per group, no deformers or parameters yet. */
  model: Model;
  /** Atlas pages, in {@link Model.textures} order. */
  textures: ModelTexture[];
  /** Things that were approximated or skipped. */
  warnings: string[];
}

/** A supported blend mode standing in for a PSD one. */
export interface BlendMapping {
  /** The mode to use. */
  mode: BlendMode;
  /** False when it only approximates the PSD mode. */
  exact: boolean;
}

/**
 * Maps a PSD blend mode onto the ones the renderer supports.
 *
 * @param mode - PSD blend mode name.
 * @returns The closest supported mode, and whether it is exact.
 */
export function mapBlendMode(mode: string): BlendMapping {
  switch (mode) {
    case 'normal':
    case 'pass through':
      return { mode: 'normal', exact: true };
    case 'multiply':
      return { mode: 'multiply', exact: true };
    case 'linear dodge':
      return { mode: 'additive', exact: true };
    case 'screen':
    case 'color dodge':
    case 'lighten':
    case 'lighter color':
      return { mode: 'additive', exact: false };
    case 'darken':
    case 'color burn':
    case 'linear burn':
    case 'darker color':
      return { mode: 'multiply', exact: false };
    default:
      return { mode: 'normal', exact: false };
  }
}

/**
 * Makes ids that are unique within one model from free-form names.
 */
export class IdAllocator {
  /** Ids handed out so far. */
  readonly used = new Set<Id>();

  /**
   * Returns a fresh id built from a prefix and a name.
   *
   * @param prefix - Kind prefix such as `part` or `mesh`.
   * @param name - Name to slugify.
   * @returns An id not handed out before.
   */
  allocate(prefix: string, name: string): Id {
    const slug =
      name
        .normalize('NFKD')
        .replace(/[^\w]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'layer';
    let id = `${prefix}_${slug}`;
    for (let n = 2; this.used.has(id); n++) id = `${prefix}_${slug}_${n}`;
    this.used.add(id);
    return id;
  }
}

/** A layer waiting to be packed, with what it needs to become a mesh. */
interface PendingMesh {
  /** The mesh, without uvs or positions yet. */
  mesh: ArtMesh;
  /** Pixels cropped to content. */
  crop: RgbaImage;
  /** Crop's left edge in document pixels. */
  left: number;
  /** Crop's top edge in document pixels. */
  top: number;
  /** Mesh geometry in crop pixels. */
  geometry: MeshGeometry;
  /** Layer opacity. */
  opacity: number;
}

/**
 * Builds a model from a layer tree: groups become parts, layers with pixels
 * become auto-meshed art meshes (back to front in layer order), clipped
 * layers are masked by their base layer, and all pixels are packed into
 * atlas pages.
 *
 * Hidden layers and layers inside hidden groups become meshes with
 * `visible: false`. Group opacity becomes the part's opacity.
 *
 * @param doc - The layers.
 * @param options - Meshing, atlas and placement options.
 * @returns The model, its atlas pages, and warnings.
 */
export function layersToModel(doc: LayerDocument, options: PsdImportOptions = {}): PsdImportResult {
  const warnings: string[] = [];
  const ids = new IdAllocator();
  const parts: Part[] = [];
  const pending: PendingMesh[] = [];
  const ppu = options.pixelsPerUnit ?? 1;
  const meshOptions = options.mesh ?? {};
  const margin = meshOptions.margin ?? 2;

  /**
   * Adds the meshes and parts for a list of sibling layers.
   *
   * @param nodes - Siblings, bottom to top.
   * @param part - Enclosing part id.
   * @param visible - False when an ancestor group is hidden.
   */
  const visit = (nodes: readonly LayerNode[], part: Id | null, visible: boolean): void => {
    let clipBase: Id | null = null;
    nodes.forEach((node, siblingIndex) => {
      const shown = visible && node.visible;
      if (!shown && options.skipHidden) return;
      const blend = mapBlendMode(node.blendMode);
      if (node.kind === 'group') {
        clipBase = null;
        const id = ids.allocate('part', node.name);
        parts.push({
          id,
          name: node.name,
          parent: part,
          keyforms: {
            parameters: [],
            keys: [],
            forms: [{ opacity: node.opacity, drawOrder: siblingIndex }],
          },
        });
        if (node.blendMode !== 'pass through' && node.blendMode !== 'normal') {
          warnings.push(
            `Group "${node.name}": blend mode "${node.blendMode}" is not applied to groups`,
          );
        }
        visit(node.children, id, shown);
        return;
      }
      const bounds = contentBounds(node.image);
      if (!bounds) {
        warnings.push(`Layer "${node.name}" has no pixels and was skipped`);
        if (!node.clipping) clipBase = null;
        return;
      }
      if (!blend.exact) {
        warnings.push(
          `Layer "${node.name}": blend mode "${node.blendMode}" approximated as "${blend.mode}"`,
        );
      }
      const crop = cropImage(node.image, bounds);
      let geometry: MeshGeometry | null;
      try {
        geometry = autoMesh(crop, meshOptions);
      } catch (error) {
        warnings.push(
          `Layer "${node.name}": auto-mesh failed (${String(error)}); used a rectangle`,
        );
        geometry = null;
      }
      geometry ??= quadMesh(crop.width, crop.height);
      const id = ids.allocate('mesh', node.name);
      const masks = node.clipping && clipBase ? [clipBase] : [];
      if (node.clipping && !clipBase)
        warnings.push(`Layer "${node.name}" is clipped but has no base layer`);
      if (!node.clipping) clipBase = id;
      const mesh: ArtMesh = {
        id,
        name: node.name,
        part,
        parentDeformer: null,
        texture: 0,
        uvs: new Float32Array(),
        indices: geometry.indices,
        blendMode: blend.mode,
        masks,
        invertMask: false,
        culling: false,
        keyforms: { parameters: [], keys: [], forms: [] },
      };
      if (!shown) mesh.visible = false;
      pending.push({
        mesh,
        crop,
        left: node.left + bounds.x,
        top: node.top + bounds.y,
        geometry,
        opacity: node.opacity,
      });
    });
  };
  visit(doc.children, null, true);

  const padding = Math.max(options.atlas?.padding ?? 4, Math.ceil(margin) + 2);
  const largest = Math.max(0, ...pending.map((p) => Math.max(p.crop.width, p.crop.height)));
  const atlasOptions: PackOptions = {
    ...options.atlas,
    padding,
    maxSize:
      options.atlas?.maxSize ??
      Math.min(LARGEST_ATLAS_PAGE, Math.max(2048, nextPowerOfTwo(largest + 2 * padding))),
  };
  const atlas = buildAtlas(
    pending.map((p) => p.crop),
    atlasOptions,
  );
  const originX = doc.width / 2;
  const originY = doc.height / 2;
  const meshes = pending.map((p, i) => {
    const placement = atlas.placements[i]!;
    const page = atlas.pages[placement.page]!;
    const local = p.geometry.positions;
    const positions = new Float32Array(local.length);
    for (let k = 0; k < local.length; k += 2) {
      positions[k] = (p.left + local[k]! - originX) / ppu;
      positions[k + 1] = (p.top + local[k + 1]! - originY) / ppu;
    }
    p.mesh.texture = placement.page;
    p.mesh.uvs = atlasUvs(local, placement, page);
    p.mesh.keyforms.forms.push({ positions, opacity: p.opacity, drawOrder: i });
    return p.mesh;
  });
  const texturePath =
    options.texturePath ??
    ((index: number) => `textures/texture_${String(index).padStart(2, '0')}.png`);
  const textures =
    pending.length === 0 ? [] : atlas.pages.map((image, i) => ({ path: texturePath(i), image }));
  const model: Model = {
    formatVersion: MODEL_FORMAT_VERSION,
    canvas: { width: doc.width, height: doc.height, originX, originY, pixelsPerUnit: ppu },
    textures: textures.map((t) => t.path),
    parameters: [],
    parts,
    deformers: [],
    meshes,
  };
  return { model, textures, warnings };
}

/** Options for {@link importPsd}. */
export interface ImportPsdOptions extends PsdImportOptions {
  /** Encodes each atlas page into {@link ModelTexture.data}, for example as PNG. */
  encode?: ImageEncoder;
}

/**
 * Imports a PSD file as a model: {@link decodePsd}, then
 * {@link layersToModel}, then encodes the atlas pages if an encoder is
 * given.
 *
 * @param bytes - The PSD file.
 * @param options - Import options.
 * @returns The model, its textures and warnings.
 */
export async function importPsd(
  bytes: ArrayBuffer | Uint8Array,
  options: ImportPsdOptions = {},
): Promise<PsdImportResult> {
  const result = layersToModel(decodePsd(bytes), options);
  if (options.encode) {
    for (const texture of result.textures) texture.data = await options.encode(texture.image);
  }
  return result;
}
