/**
 * Keeps each mesh's GPU buffers in step with the mesh, for both backends.
 *
 * @module
 */
import type { ArtMesh, Id } from '@vis-anima/core';

/** One mesh's uploaded buffers, with the arrays they were made from. */
interface Upload<T> {
  /** The backend's buffers. */
  buffers: T;
  /** The mesh's texture coordinates when uploaded. */
  uvs: Float32Array;
  /** The mesh's triangle indices when uploaded. */
  indices: Uint16Array;
}

/**
 * GPU buffers by mesh id. A mesh is uploaded the first time it is asked for,
 * and again whenever its triangles or texture coordinates are new arrays:
 * an editor that splits, cuts or re-meshes meshes poses the new model without
 * handing it to the renderer again, and a mesh it adds has a new id.
 *
 * @template T - The backend's buffers for one mesh.
 */
export class MeshUploads<T> {
  /** Uploads by mesh id. */
  private readonly uploads = new Map<Id, Upload<T>>();

  /** Creates a mesh's buffers. */
  private readonly upload: (mesh: ArtMesh) => T;
  /** Frees a mesh's buffers. */
  private readonly release: (buffers: T) => void;

  /**
   * Creates an empty cache.
   *
   * @param upload - Creates a mesh's buffers.
   * @param release - Frees a mesh's buffers.
   */
  constructor(upload: (mesh: ArtMesh) => T, release: (buffers: T) => void) {
    this.upload = upload;
    this.release = release;
  }

  /**
   * Returns a mesh's buffers, uploading them first when missing or stale.
   *
   * @param mesh - The mesh.
   * @returns Its buffers.
   */
  get(mesh: ArtMesh): T {
    const current = this.uploads.get(mesh.id);
    if (current && current.uvs === mesh.uvs && current.indices === mesh.indices)
      return current.buffers;
    if (current) this.release(current.buffers);
    const buffers = this.upload(mesh);
    this.uploads.set(mesh.id, { buffers, uvs: mesh.uvs, indices: mesh.indices });
    return buffers;
  }

  /**
   * Returns a mesh's buffers if it was uploaded, without uploading.
   *
   * @param id - The mesh id.
   * @returns The buffers, or undefined.
   */
  peek(id: Id): T | undefined {
    return this.uploads.get(id)?.buffers;
  }

  /**
   * Frees the buffers of meshes that are no longer in the model.
   *
   * @param keep - Ids of the meshes still in use.
   */
  prune(keep: ReadonlyMap<Id, unknown>): void {
    if (this.uploads.size <= keep.size) return;
    for (const [id, upload] of this.uploads)
      if (!keep.has(id)) {
        this.release(upload.buffers);
        this.uploads.delete(id);
      }
  }

  /** Frees every mesh's buffers. */
  clear(): void {
    for (const upload of this.uploads.values()) this.release(upload.buffers);
    this.uploads.clear();
  }
}
