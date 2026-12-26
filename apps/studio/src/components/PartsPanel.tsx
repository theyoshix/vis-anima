/**
 * The parts list: the character's parts by plain name with a picture of
 * each. Selecting one selects all its meshes.
 *
 * @module
 */
import { decodeImage } from '@vis-anima/player';
import { useEffect, useState } from 'react';
import { partsKey, isFinished, partsOf, type CharacterPart } from '../editing/parts.js';
import { drawPartPictures } from '../part-pictures.js';
import { currentModel, studioStore, useStudio } from '../store.js';

/**
 * Pictures of the open model's parts, drawn again when a document is opened
 * or its parts change.
 *
 * @returns Image URLs by part id; empty until they are ready.
 */
function usePartPictures(): ReadonlyMap<string, string> {
  const revision = useStudio((s) => s.doc?.revision ?? null);
  const key = useStudio((s) => partsKey(currentModel(s)));
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    const state = studioStore.getState();
    const model = currentModel(state);
    if (!model || !state.doc) return;
    let cancelled = false;
    Promise.all(state.doc.textures.map(decodeImage))
      .then((images) => {
        if (!cancelled) setPictures(drawPartPictures(model, images, partsOf(model)));
      })
      // The list still works without pictures, and the viewport reports textures it cannot read.
      .catch(() => undefined);
    return () => {
      cancelled = true;
      setPictures(new Map());
    };
  }, [revision, key]);
  return pictures;
}

/**
 * The parts list.
 *
 * @returns The list.
 */
export function PartsPanel() {
  const model = useStudio(currentModel);
  const selection = useStudio((s) => s.selection);
  const hovered = useStudio((s) => s.hovered);
  const pictures = usePartPictures();
  if (!model) return <p className="hint">The parts of your character will be listed here.</p>;
  const s = studioStore.getState();

  /**
   * One row.
   *
   * @param part - The part.
   * @returns The row.
   */
  const row = (part: CharacterPart) => {
    const picture = pictures.get(part.id);
    const selected = part.ids.some((id) => selection.includes(id));
    const finished = isFinished(model, part);
    const pointed = part.ids.some((id) => hovered.includes(id));
    return (
      <li key={part.id}>
        <button
          className={`part${finished ? ' is-finished' : ''}${pointed ? ' is-hovered' : ''}`}
          aria-pressed={selected}
          disabled={!part.ids.length}
          title={part.missing}
          onClick={(e) =>
            s.select(part.ids, e.shiftKey || e.ctrlKey || e.metaKey ? 'toggle' : 'replace')
          }
          onPointerEnter={() => s.setHovered(part.ids)}
          onPointerLeave={() => s.setHovered([])}
        >
          <span className="part__picture">{picture && <img src={picture} alt="" />}</span>
          <span className="part__name">{part.name}</span>
          {part.missing && <span className="part__note">needs a layer</span>}
          {finished && !part.scenery && <span className="part__note">finished</span>}
        </button>
      </li>
    );
  };

  const parts = partsOf(model);
  const toRig = parts.filter((p) => p.ids.length && !p.scenery);
  return (
    <>
      <p className="parts__count">
        {toRig.filter((p) => isFinished(model, p)).length} of {toRig.length} finished
      </p>
      <ul className="parts">{parts.map(row)}</ul>
    </>
  );
}
