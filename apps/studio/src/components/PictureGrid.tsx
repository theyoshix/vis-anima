/**
 * A grid of pictures to choose from.
 *
 * @module
 */

/** Something to choose. */
export interface PictureChoice {
  /** Identifies it, and its picture. */
  key: string;
  /** What it is called. */
  label: string;
  /** More about it, shown on hover. */
  hint?: string;
  /** Whether it is on. */
  on: boolean;
}

/** Props for {@link PictureGrid}. */
export interface PictureGridProps {
  /** What to choose from. */
  choices: readonly PictureChoice[];
  /** Image URLs by key. */
  pictures: ReadonlyMap<string, string>;
  /**
   * Called with what was chosen.
   *
   * @param key - The choice's key.
   */
  onChoose: (key: string) => void;
}

/**
 * The grid. A choice without a picture yet shows its name only.
 *
 * @param props - The choices and their pictures.
 * @returns The buttons.
 */
export function PictureGrid({ choices, pictures, onChoose }: PictureGridProps) {
  return (
    <div className="pictures">
      {choices.map(({ key, label, hint, on }) => (
        <button
          key={key}
          className="picture"
          aria-pressed={on}
          title={hint || undefined}
          onClick={() => onChoose(key)}
        >
          <span className="picture__frame">
            {pictures.has(key) && <img src={pictures.get(key)} alt="" />}
          </span>
          <span className="picture__name">{label}</span>
        </button>
      ))}
    </div>
  );
}
