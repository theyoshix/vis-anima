import { describe, expect, it } from 'vitest';
import { createWarpDeformer } from './editing/deformers.js';
import { addObjectKey } from './editing/objects.js';
import { testModel } from './editing/test-fixtures.js';
import { createStudioStore, currentModel, isDirty } from './store.js';

function openStore() {
  const store = createStudioStore();
  store.getState().open({ model: testModel(), textures: [], name: 'test', meta: {}, warnings: [] });
  return store;
}

describe('studio store', () => {
  it('opens a document with default values', () => {
    const s = openStore().getState();
    expect(s.values.ParamAngleX).toBe(0);
    expect(s.activeParameter).toBe('ParamAngleX');
    expect(isDirty(s)).toBe(false);
  });

  it('records edits and undoes them, fixing the selection', () => {
    const store = openStore();
    let id = '';
    store.getState().edit('New warp', (m) => {
      const out = createWarpDeformer(m, { children: ['Face'] });
      id = out.id;
      return out.model;
    });
    store.getState().select([id]);
    expect(isDirty(store.getState())).toBe(true);
    store.getState().undo();
    expect(currentModel(store.getState())?.deformers).toHaveLength(0);
    expect(store.getState().selection).toEqual([]);
    store.getState().redo();
    expect(currentModel(store.getState())?.deformers).toHaveLength(1);
  });

  it('turns a gesture into one undo step', () => {
    const store = openStore();
    const s = store.getState();
    s.beginGesture('Drag');
    for (const v of [-10, -20, -30])
      store.getState().updateGesture((m) => addObjectKey(m, 'Face', 'ParamAngleX', v));
    store.getState().endGesture();
    const h = store.getState().history;
    expect(h?.past).toHaveLength(1);
    expect(h?.present.state.meshes[0]?.keyforms.keys).toEqual([[-30]]);
    store.getState().undo();
    expect(currentModel(store.getState())?.meshes[0]?.keyforms.parameters).toEqual([]);
  });

  it('reports failed edits in the status bar', () => {
    const store = openStore();
    const ok = store.getState().edit('Bad', () => {
      throw new Error('nope');
    });
    expect(ok).toBe(false);
    expect(store.getState().status).toBe('nope');
    expect(store.getState().statusIsError).toBe(true);
  });

  it('marks the document saved', () => {
    const store = openStore();
    store.getState().edit('Key', (m) => addObjectKey(m, 'Face', 'ParamAngleX', 0));
    store.getState().markSaved();
    expect(isDirty(store.getState())).toBe(false);
  });
});
