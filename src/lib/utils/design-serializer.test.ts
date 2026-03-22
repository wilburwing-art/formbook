import { describe, it, expect } from 'vitest';
import { serialize, deserialize, CURRENT_SCHEMA_VERSION } from './design-serializer';
import { createDefaultDesign } from '../geometry/assembly';

describe('design-serializer', () => {
  it('round-trip serialize/deserialize is lossless', () => {
    const original = createDefaultDesign();
    const json = serialize(original);
    const restored = deserialize(json);

    // schemaVersion is injected by serialize, so both should match
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(restored.meta).toEqual(original.meta);
    expect(restored.vessel).toEqual(original.vessel);
    expect(restored.foot).toEqual(original.foot);
    expect(restored.rim).toEqual(original.rim);
    expect(restored.clayBody).toEqual(original.clayBody);
    expect(restored.firingNotes).toEqual(original.firingNotes);
  });

  it('serialized output contains schemaVersion', () => {
    const design = createDefaultDesign();
    const json = serialize(design);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(parsed['schemaVersion']).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('deserialize handles missing schemaVersion gracefully', () => {
    const design = createDefaultDesign();
    const raw = JSON.stringify(design);
    // Remove schemaVersion to simulate legacy data
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    delete parsed['schemaVersion'];
    const withoutVersion = JSON.stringify(parsed);

    const restored = deserialize(withoutVersion);
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(restored.meta.name).toBe(design.meta.name);
  });

  it('preserves unknown fields on deserialize', () => {
    const design = createDefaultDesign();
    const raw = JSON.stringify({
      ...design,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      futureField: 'hello',
      anotherFutureField: { nested: true },
    });

    const restored = deserialize(raw);
    expect(restored._unknown).toBeDefined();
    expect(restored._unknown!['futureField']).toBe('hello');
    expect(restored._unknown!['anotherFutureField']).toEqual({ nested: true });
  });

  it('re-emits unknown fields on serialize', () => {
    const design = createDefaultDesign();
    design._unknown = { futureField: 'hello', anotherFutureField: { nested: true } };

    const json = serialize(design);
    const parsed = JSON.parse(json) as Record<string, unknown>;

    // Unknown fields should be at the top level, not nested under _unknown
    expect(parsed['futureField']).toBe('hello');
    expect(parsed['anotherFutureField']).toEqual({ nested: true });
    expect(parsed['_unknown']).toBeUndefined();
  });
});
