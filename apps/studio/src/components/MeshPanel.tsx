/**
 * The Mesh section of points and keys: vertex and triangle counts, the switch
 * into mesh mode, and re-meshing at a chosen density.
 *
 * @module
 */
import type { RgbaImage } from '@vis-anima/authoring';
import type { ArtMesh } from '@vis-anima/core';
import { decodeImage } from '@vis-anima/player';
import { useState } from 'react';
import { artSizeOf, remesh, removeVertices, suggestedSpacing } from '../editing/mesh-mode.js';
import { studioStore, useStudio } from '../store.js';
import { NumberField, Section } from './fields.js';

/**
 * Decodes a texture into plain pixels.
 *
 * @param bytes - The encoded texture.
 * @returns Its pixels.
 */
export async function decodePage(bytes: Uint8Array): Promise<RgbaImage> {
  const bitmap = await decodeImage(bytes);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot read texture pixels.');
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  bitmap.close();
  return { width: canvas.width, height: canvas.height, data };
}

/** Removes the selected vertices of the mesh being edited in mesh mode. */
export function deleteSelectedVertices(): void {
  const s = studioStore.getState();
  const id = s.selection[0];
  const points = s.selectedPoints;
  const textures = s.doc?.textures;
  if (!s.meshMode || !id || !points.length || !textures) return;
  const removed = s.edit(points.length === 1 ? 'Delete vertex' : 'Delete vertices', (m) => {
    const mesh = m.meshes.find((x) => x.id === id);
    if (!mesh) return m;
    return removeVertices(m, id, points, artSizeOf(textures, mesh));
  });
  if (removed) s.setSelectedPoints([]);
}

/** Props for {@link MeshPanel}. */
interface MeshPanelProps {
  /** The mesh. */
  mesh: ArtMesh;
}

/**
 * The Mesh section for one art mesh.
 *
 * @param props - The mesh.
 * @returns The section.
 */
export function MeshPanel({ mesh }: MeshPanelProps) {
  const meshMode = useStudio((s) => s.meshMode);
  const points = useStudio((s) => s.selectedPoints.length);
  const textures = useStudio((s) => s.doc?.textures);
  const [spacing, setSpacing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const s = studioStore.getState();
  let suggested = 40;
  try {
    if (textures) suggested = suggestedSpacing(mesh, artSizeOf(textures, mesh));
  } catch {
    // An unreadable texture size: keep the plain default; the edit itself reports the problem.
  }
  const density = spacing ?? suggested;

  /** Rebuilds the mesh from its art at the chosen spacing. */
  const runRemesh = async () => {
    const bytes = textures?.[mesh.texture];
    if (!bytes) return;
    setBusy(true);
    try {
      const page = await decodePage(bytes);
      if (s.edit('Re-mesh', (m) => remesh(m, mesh.id, page, density))) s.setSelectedPoints([]);
    } catch (error) {
      s.setStatus(String(error), true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Mesh">
      <p className="hint">
        {mesh.uvs.length / 2} vertices, {mesh.indices.length / 3} triangles.
      </p>
      <div className="buttons">
        <button
          className={meshMode ? 'is-on' : undefined}
          aria-pressed={meshMode}
          title="Add, remove and move this mesh's vertices; every key keeps its shape"
          onClick={() => s.setMeshMode(!meshMode)}
        >
          {meshMode ? 'Done editing mesh' : 'Edit mesh'}
        </button>
        {meshMode && (
          <button disabled={!points} onClick={deleteSelectedVertices}>
            Delete {points === 1 ? 'vertex' : 'vertices'}
          </button>
        )}
      </div>
      {meshMode && (
        <>
          <p className="hint">
            Click on or near the mesh to add a vertex (outside, the outline grows to reach it). Drag
            vertices to slide them over the art; the picture stays put and every key keeps its
            shape. Delete removes the selected vertices; Escape finishes.
          </p>
          <div className="grid-fields">
            <NumberField
              label="Spacing (px)"
              title="Distance between vertices when re-meshing; smaller is denser"
              value={density}
              min={4}
              max={400}
              step={1}
              onCommit={setSpacing}
            />
          </div>
          <div className="buttons">
            <button
              disabled={busy}
              title="Rebuild the mesh from its art at this spacing"
              onClick={() => void runRemesh()}
            >
              {busy ? 'Re-meshing…' : 'Re-mesh'}
            </button>
          </div>
        </>
      )}
    </Section>
  );
}
