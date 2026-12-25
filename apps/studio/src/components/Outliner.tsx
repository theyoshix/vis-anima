/**
 * The outliner: the model's deformers and meshes as a tree, by deformer
 * nesting or by part.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { useState, type MouseEvent } from 'react';
import { childrenOf } from '../editing/deformers.js';
import { findObject, type RigObjectKind } from '../editing/objects.js';
import { currentModel, studioStore, useStudio } from '../store.js';

/** Short badges for each object kind. */
const BADGES: Record<RigObjectKind, string> = { mesh: 'M', warp: 'W', rotation: 'R', part: 'P' };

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

/**
 * The outliner component.
 *
 * @returns The outliner.
 */
export function Outliner() {
  const model = useStudio(currentModel);
  const selection = useStudio((s) => s.selection);
  const [mode, setMode] = useState<OutlinerMode>('deformers');
  if (!model) return <p className="hint">No model open.</p>;
  const rows = mode === 'deformers' ? deformerRows(model) : partRows(model);

  /**
   * Selects a row; Shift or Ctrl adds or removes it.
   *
   * @param event - The click.
   * @param id - Row object id.
   */
  const onClick = (event: MouseEvent, id: Id) => {
    const toggle = event.shiftKey || event.ctrlKey || event.metaKey;
    studioStore.getState().select([id], toggle ? 'toggle' : 'replace');
  };

  return (
    <div className="outliner">
      <div className="tabs tabs--small">
        <button
          className={mode === 'deformers' ? 'is-active' : ''}
          onClick={() => setMode('deformers')}
        >
          Deformers
        </button>
        <button className={mode === 'parts' ? 'is-active' : ''} onClick={() => setMode('parts')}>
          Parts
        </button>
      </div>
      <ul className="outliner__list" role="tree">
        {rows.map(({ id, depth }) => {
          const o = findObject(model, id);
          if (!o) return null;
          const hidden = o.kind === 'mesh' && o.object.visible === false;
          const bound = o.object.keyforms.parameters.length > 0;
          return (
            <li
              key={`${id}:${depth}`}
              role="treeitem"
              aria-selected={selection.includes(id)}
              className={`outliner__row${selection[0] === id ? ' is-primary' : selection.includes(id) ? ' is-selected' : ''}${hidden ? ' is-hidden' : ''}`}
              style={{ paddingLeft: 6 + depth * 14 }}
              onClick={(e) => onClick(e, id)}
              title={id}
            >
              <span className={`badge badge--${o.kind}`}>{BADGES[o.kind]}</span>
              <span className="outliner__name">{o.object.name}</span>
              {o.kind === 'mesh' && o.object.masks.length > 0 && (
                <span
                  className="outliner__clipped"
                  title={`Clipped ${o.object.invertMask ? 'outside' : 'to'} ${o.object.masks
                    .map((m) => model.meshes.find((x) => x.id === m)?.name ?? m)
                    .join(', ')}`}
                >
                  ✂
                </span>
              )}
              {bound && (
                <span className="outliner__keyed" title="Has keys">
                  ◆
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
