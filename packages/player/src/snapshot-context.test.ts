import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A stand-in WebGL2 renderer whose context can be lost on demand. */
interface FakeRenderer {
  /** True once the context is gone. */
  lost: boolean;
  /** Models uploaded to it. */
  uploads: number;
  /** Poses drawn with it. */
  draws: number;
}

const made: FakeRenderer[] = [];
/** Loses the context of the next renderer made, as it draws its first pose. */
let loseOnFirstDraw = false;

vi.mock('@vis-anima/renderer', async (original) => ({
  ...(await original<typeof import('@vis-anima/renderer')>()),
  /**
   * Makes a fake renderer and records it.
   *
   * @returns The fake.
   */
  createRenderer: () => {
    const state: FakeRenderer = { lost: false, uploads: 0, draws: 0 };
    const drop = loseOnFirstDraw;
    loseOnFirstDraw = false;
    made.push(state);
    return {
      backend: 'webgl2',
      /**
       * Reports the fake's context state.
       *
       * @returns True once lost.
       */
      isLost: () => state.lost,
      /** Does nothing. */
      resize: () => undefined,
      /** Counts an upload. */
      setModel: () => void state.uploads++,
      /** Does nothing. */
      clear: () => undefined,
      /** Counts a draw, losing the context first if asked. */
      draw: () => {
        state.draws++;
        if (drop && state.draws === 1) state.lost = true;
      },
      /** Does nothing. */
      dispose: () => undefined,
    };
  },
}));

const { Snapshotter } = await import('./snapshot.js');

const model = {
  formatVersion: 1,
  canvas: { width: 100, height: 100, originX: 50, originY: 50, pixelsPerUnit: 100 },
  textures: [],
  parameters: [],
  parts: [],
  deformers: [],
  meshes: [],
};

describe('Snapshotter and lost WebGL contexts', () => {
  beforeEach(() => {
    made.length = 0;
    vi.stubGlobal(
      'OffscreenCanvas',
      /** A canvas stand-in that hands out empty bitmaps. */
      class {
        /**
         * Gives a bitmap.
         *
         * @returns A closable stand-in.
         */
        transferToImageBitmap() {
          return { close: () => undefined };
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('starts a new context once the old one is lost, and uploads the model again', () => {
    const shots = new Snapshotter();
    shots.renderBitmap(model, [], {}, 64, 64);
    shots.renderBitmap(model, [], {}, 64, 64);
    expect(made).toHaveLength(1);
    expect(made[0]!.uploads).toBe(1);

    made[0]!.lost = true;
    shots.renderBitmap(model, [], {}, 64, 64);
    expect(made).toHaveLength(2);
    expect(made[1]!.uploads).toBe(1);
    expect(made[1]!.draws).toBe(1);
  });

  it('draws again on a new context when the context is lost mid-draw', () => {
    loseOnFirstDraw = true;
    const shots = new Snapshotter();
    shots.renderBitmap(model, [], {}, 64, 64);
    expect(made).toHaveLength(2);
    expect(made[1]!.draws).toBe(1);
  });
});
