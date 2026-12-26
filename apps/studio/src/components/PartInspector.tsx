/**
 * The right-hand panel in Build: the sliders that move the selected part,
 * and points and keys for detailed rigging.
 *
 * @module
 */
import { findObject } from '../editing/objects.js';
import { isFinished, partsOf, setFinished } from '../editing/parts.js';
import { currentModel, studioStore, useStudio } from '../store.js';
import { ParametersPanel } from './ParametersPanel.js';
import { RigInspector } from './RigInspector.js';

/** Props for {@link Notes}. */
interface NotesProps {
  /** What they are about, shown with how many there are. */
  title: string;
  /** The notes. */
  notes: readonly string[];
}

/**
 * Notes from importing or auto-rigging, folded away until wanted.
 *
 * @param props - The heading and notes.
 * @returns The notes, or nothing when there are none.
 */
function Notes({ title, notes }: NotesProps) {
  if (!notes.length) return null;
  return (
    <details className="warnings">
      <summary>
        {title} ({notes.length})
      </summary>
      <ul>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </details>
  );
}

/**
 * The Build panel.
 *
 * @returns The panel.
 */
export function PartInspector() {
  const model = useStudio(currentModel);
  const doc = useStudio((s) => s.doc);
  const selection = useStudio((s) => s.selection);
  const detail = useStudio((s) => s.detail);
  if (!model) return <p className="hint">Select a part of your character to work on it.</p>;

  const chosen = partsOf(model).filter((p) => p.ids.some((id) => selection.includes(id)));
  // One layer of a part moves with the whole part, so show the part's sliders. A deformer has its own.
  const onlyMeshes = selection.every((id) => findObject(model, id)?.kind === 'mesh');
  const moved = onlyMeshes ? chosen.flatMap((p) => p.ids) : selection;
  // With nothing selected, the button is about the whole character.
  const all = partsOf(model).filter((p) => p.ids.length && !p.scenery);
  const about = selection.length ? chosen.filter((p) => !p.scenery) : all;
  const finished = about.length > 0 && about.every((p) => isFinished(model, p));
  const what = about.length === 1 ? about[0]?.name : about === all ? 'everything' : 'parts';
  const first = selection[0] ? findObject(model, selection[0]) : undefined;
  const title =
    chosen.length === 1
      ? chosen[0]?.name
      : chosen.length > 1
        ? `${chosen.length} parts`
        : (first?.object.name ?? 'Whole character');

  return (
    <div className="inspector">
      <h2 className="pane__title">{title}</h2>
      <ParametersPanel ids={moved} />
      {about.length > 0 && (
        <button
          className={`finish${finished ? '' : ' button--primary'}`}
          onClick={() =>
            studioStore.getState().edit(finished ? `Reopen ${what}` : `Finish ${what}`, (m) =>
              setFinished(
                m,
                about.flatMap((p) => p.ids),
                !finished,
              ),
            )
          }
          title={
            finished
              ? 'Turn it back to light, as still to do'
              : 'Turn it from light to paint, and count it as done'
          }
        >
          {finished ? 'Not finished yet' : about === all ? 'Mark all finished' : 'Mark finished'}
        </button>
      )}
      <button
        className="detail-toggle"
        aria-expanded={detail}
        onClick={() => studioStore.getState().setDetail(!detail)}
        title="Edit the mesh points, keys and deformers behind the sliders"
      >
        Points and keys
      </button>
      {detail && <RigInspector />}
      <Notes title="Import notes" notes={doc?.warnings ?? []} />
      <Notes title="Auto-rig notes" notes={doc?.rigWarnings ?? []} />
    </div>
  );
}
