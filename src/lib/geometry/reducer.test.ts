import { describe, it, expect } from 'vitest';
import { designReducer } from './reducer';
import { createDefaultDesign } from './assembly';
import { CLAY_BODIES } from './clay-bodies';
import type { PotteryDesign } from './types';

function freshState(): PotteryDesign {
  return createDefaultDesign();
}

describe('designReducer', () => {
  it('SET_PROFILE changes vessel.profileKey', () => {
    const state = freshState();
    const next = designReducer(state, { type: 'SET_PROFILE', profileKey: 'cereal' });
    expect(next.vessel.profileKey).toBe('cereal');
  });

  it('SET_BODY merges patch into vessel', () => {
    const state = freshState();
    const next = designReducer(state, {
      type: 'SET_BODY',
      patch: { wallThicknessMm: 8 },
    });
    expect(next.vessel.wallThicknessMm).toBe(8);
    // Other vessel fields remain unchanged
    expect(next.vessel.profileKey).toBe(state.vessel.profileKey);
  });

  it('SET_RIM merges patch into rim', () => {
    const state = freshState();
    const next = designReducer(state, {
      type: 'SET_RIM',
      patch: { flareMm: 3 },
    });
    expect(next.rim.flareMm).toBe(3);
    // Other rim fields remain unchanged
    expect(next.rim.typeKey).toBe(state.rim.typeKey);
  });

  it('SET_NAME updates meta.name', () => {
    const state = freshState();
    const next = designReducer(state, { type: 'SET_NAME', name: 'My Bowl' });
    expect(next.meta.name).toBe('My Bowl');
  });

  it('SET_NOTES updates firingNotes', () => {
    const state = freshState();
    const next = designReducer(state, {
      type: 'SET_NOTES',
      notes: 'Cone 6 oxidation',
    });
    expect(next.firingNotes).toBe('Cone 6 oxidation');
  });

  it('SET_CLAY looks up clay body and converts shrinkage', () => {
    const state = freshState();
    const next = designReducer(state, { type: 'SET_CLAY', clayKey: 'porcelain' });
    const porcelain = CLAY_BODIES['porcelain'];
    expect(next.clayBody.key).toBe('porcelain');
    expect(next.clayBody.name).toBe(porcelain.name);
    // Shrinkage stored as decimal (divided by 100)
    expect(next.clayBody.shrinkage).toBe(porcelain.shrinkage / 100);
    expect(next.clayBody.density).toBe(porcelain.density);
  });

  it('SET_CLAY with unknown key returns state unchanged', () => {
    const state = freshState();
    const next = designReducer(state, { type: 'SET_CLAY', clayKey: 'nonexistent' });
    expect(next).toBe(state);
  });

  it('LOAD_ENTRY replaces state and clears id', () => {
    const state = freshState();
    const loaded: PotteryDesign = {
      ...freshState(),
      id: 'abc-123',
      meta: { ...freshState().meta, name: 'Loaded Bowl' },
    };
    const next = designReducer(state, { type: 'LOAD_ENTRY', design: loaded });
    expect(next.meta.name).toBe('Loaded Bowl');
    expect(next.id).toBeUndefined();
  });

  it('SET_ENTRY_ID sets the id field', () => {
    const state = freshState();
    expect(state.id).toBeUndefined();
    const next = designReducer(state, { type: 'SET_ENTRY_ID', id: 'abc-def-123' });
    expect(next.id).toBe('abc-def-123');
    // Other state unchanged
    expect(next.vessel).toEqual(state.vessel);
  });

  it('RESET returns fresh default design', () => {
    const state: PotteryDesign = {
      ...freshState(),
      meta: { ...freshState().meta, name: 'Modified' },
      firingNotes: 'some notes',
    };
    const next = designReducer(state, { type: 'RESET' });
    expect(next.meta.name).toBe('Untitled');
    expect(next.vessel.profileKey).toBe('fargklar-real');
    expect(next.schemaVersion).toBe(1);
  });
});
