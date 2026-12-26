/**
 * The left panel in Animate: everything the character can do, and its
 * expressions, as pictures to click.
 *
 * @module
 */
import { titleOf } from '../editing/moves.js';
import { NEUTRAL_PICTURE, useMoves, usePosePictures } from '../pose-pictures.js';
import { playMove, tryExpression, useRehearsal } from '../rehearsal.js';
import { currentModel, useStudio } from '../store.js';
import { PictureGrid, type PictureChoice } from './PictureGrid.js';

/**
 * Expressions as choices, starting with none.
 *
 * @param names - The model's expressions.
 * @param worn - The one that is on, or null.
 * @returns The choices, keyed like their pictures.
 */
export function expressionChoices(names: readonly string[], worn: string | null): PictureChoice[] {
  return [
    { key: NEUTRAL_PICTURE, label: 'Neutral', on: worn === null },
    ...names.map((name) => ({ key: `face:${name}`, label: titleOf(name), on: worn === name })),
  ];
}

/**
 * The moves panel.
 *
 * @returns The panel.
 */
export function MovesPanel() {
  const model = useStudio(currentModel);
  const moves = useMoves();
  const pictures = usePosePictures();
  const playing = useRehearsal((s) => s.move);
  const worn = useRehearsal((s) => s.expression);
  if (!model) return <p className="hint">Open a character to see what it can do.</p>;
  const expressions = [...new Set(model.expressions?.map((e) => e.name))];
  return (
    <>
      <p className="pane__lead">Click one to play it.</p>
      <PictureGrid
        choices={moves.map((m) => ({
          key: `move:${m.name}`,
          label: m.label,
          hint: m.hint,
          on: playing === m.name,
        }))}
        pictures={pictures}
        onChoose={(key) => {
          const move = moves.find((m) => `move:${m.name}` === key);
          if (move) playMove(move);
        }}
      />
      {expressions.length > 0 && (
        <>
          <h2>Expressions</h2>
          <PictureGrid
            choices={expressionChoices(expressions, worn)}
            pictures={pictures}
            onChoose={(key) => tryExpression(key.slice(NEUTRAL_PICTURE.length) || null)}
          />
        </>
      )}
    </>
  );
}
