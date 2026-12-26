/**
 * The outliner: the model's deformers and meshes as a tree, by deformer
 * nesting or by part.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { childrenOf } from '../editing/deformers.js';
import { findObject, type RigObjectKind } from '../editing/objects.js';
import { currentModel, studioStore, useStudio } from '../store.js';

/** How the tree is arranged. */
type OutlinerMode = 'deformers' | 'parts';

/** A tree row. */
interface Row {
  /** Object id. */
  id: Id;
  /** Nesting depth. */
  depth: number;
}

/**
 * Lists the deformer tree, parents before children.
 *
 * @param model - The model.
 * @returns Rows.
 */
export function deformerRows(model: Model): Row[] {
  const rows: Row[] = [];
  /**
   * Adds one deformer's children.
   *
   * @param parent - Deformer id, or null for the canvas.
   * @param depth - Depth of the children.
   */
  const visit = (parent: Id | null, depth: number) => {
    for (const id of childrenOf(model, parent)) {
      rows.push({ id, depth });
      if (model.deformers.some((d) => d.id === id) && depth < 64) visit(id, depth + 1);
    }
  };
  visit(null, 0);
  return rows;
}

/**
 * Lists parts with their deformers and meshes. Objects in no part come last.
 *
 * @param model - The model.
 * @returns Rows.
 */
export function partRows(model: Model): Row[] {
  const rows: Row[] = [];
  /**
   * Adds the contents of a part.
   *
   * @param part - Part id, or null for objects in no part.
   * @param depth - Depth of the contents.
   */
  const visit = (part: Id | null, depth: number) => {
    for (const p of model.parts.filter((x) => x.parent === part)) {
      rows.push({ id: p.id, depth });
      if (depth < 64) visit(p.id, depth + 1);
    }
    for (const d of model.deformers.filter((x) => x.part === part)) rows.push({ id: d.id, depth });
    for (const m of model.meshes.filter((x) => x.part === part)) rows.push({ id: m.id, depth });
  };
  visit(null, 0);
  return rows;
}

/** Outline drawings for each object kind, on a 16 by 16 grid. */
const KIND_PATHS: Record<RigObjectKind, string> = {
  mesh: 'M2 13 8 2.5 14 13ZM8 2.5V13M5 7.8 8 13l3-5.2',
  warp: 'M2.5 2.5h11v11h-11ZM6.2 2.5q2 5.5 0 11M9.8 2.5q2 5.5 0 11M2.5 8h11',
  rotation: 'M8 11V2M5.5 4.5 8 2l2.5 2.5M4.6 7.5a4.5 4.5 0 1 0 6.8 0',
  part: 'M2 13V3.5h4.5L8 5.5h6V13Z',
};

/** What each object kind is called. */
export const KIND_NAMES: Record<RigObjectKind, string> = {
  mesh: 'Mesh',
  warp: 'Warp deformer',
  rotation: 'Rotation deformer',
  part: 'Layer group',
};

/** Props for {@link KindIcon}. */
interface KindIconProps {
  /** The kind. */
  kind: RigObjectKind;
}

/**
 * The drawing for an object kind, in the colour it has on the canvas.
 *
 * @param props - The kind.
 * @returns The icon.
 */
export function KindIcon({ kind }: KindIconProps) {
  return (
    <svg className={`kind kind--${kind}`} viewBox="0 0 16 16" role="img">
      <title>{KIND_NAMES[kind]}</title>
      <path d={KIND_PATHS[kind]} />
    </svg>
  );
}

/**
 * The outliner component.
 *
 * @returns The outliner.
 */
export function Outliner() {
  const model = useStudio(currentModel);
  const selection = useStudio((s) => s.selection);
  const hovered = useStudio((s) => s.hovered);
  const [mode, setMode] = useState<OutlinerMode>('deformers');
  const list = useRef<HTMLUListElement>(null);
  const first = selection[0];

  // Something chosen on the character may be far down the list.
  useEffect(() => {
    list.current?.querySelector('.is-primary')?.scrollIntoView({ block: 'nearest' });
  }, [first, mode]);

  if (!model) return <p className="hint">No model open.</p>;
  const rows = mode === 'deformers' ? deformerRows(model) : partRows(model);
  const s = studioStore.getState();

  return (
    <div className="outliner">
      <div className="outliner__modes" role="group" aria-label="Arrange by">
        <span>Arrange by</span>
        <button aria-pressed={mode === 'deformers'} onClick={() => setMode('deformers')}>
          What moves what
        </button>
        <button aria-pressed={mode === 'parts'} onClick={() => setMode('parts')}>
          Layers
        </button>
      </div>
      <ul className="outliner__list" ref={list}>
        {rows.map(({ id, depth }) => {
          const o = findObject(model, id);
          if (!o) return null;
          const hidden = o.kind === 'mesh' && o.object.visible === false;
          const bound = o.object.keyforms.parameters.length > 0;
          const state = [
            first === id && 'is-primary',
            hidden && 'is-hidden',
            hovered.includes(id) && 'is-hovered',
          ];
          return (
            <li key={`${id}:${depth}`} style={{ '--depth': depth } as CSSProperties}>
              <button
                className={['row', 'outliner__row', ...state].filter(Boolean).join(' ')}
                aria-pressed={selection.includes(id)}
                onClick={(e) =>
                  s.select([id], e.shiftKey || e.ctrlKey || e.metaKey ? 'toggle' : 'replace')
                }
                onDoubleClick={() => s.zoomToSelection()}
                onPointerEnter={() => s.setHovered([id])}
                onPointerLeave={() => s.setHovered([])}
                title={o.object.name}
              >
                <KindIcon kind={o.kind} />
                <span className="row__name">{o.object.name}</span>
                {o.kind === 'mesh' && o.object.masks.length > 0 && (
                  <span
                    className="row__note"
                    title={`Clipped ${o.object.invertMask ? 'outside' : 'to'} ${o.object.masks
                      .map((m) => model.meshes.find((x) => x.id === m)?.name ?? m)
                      .join(', ')}`}
                  >
                    clipped
                  </span>
                )}
                {bound && (
                  <span
                    className="outliner__keyed"
                    title="Has keys"
                    role="img"
                    aria-label="Has keys"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
