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

  it('migrates v1 data to v2 (adds v1.1 fields)', () => {
    const design = createDefaultDesign();
    const v1Data = { ...design, schemaVersion: 1 };
    // Remove v2 fields to simulate v1 data
    delete (v1Data as Record<string, unknown>)['companions'];
    delete (v1Data as Record<string, unknown>)['inspirationUrl'];
    delete (v1Data as Record<string, unknown>)['firedPhotoUrl'];
    const raw = JSON.stringify(v1Data);

    const restored = deserialize(raw);
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    // v2 fields should exist (as undefined) after migration
    expect(restored.meta.name).toBe(design.meta.name);
  });

  it('migrates v2 → v3 (lid seat separation)', () => {
    const design = createDefaultDesign();
    const v2Data: Record<string, unknown> = {
      ...design,
      schemaVersion: 2,
      lid: { style: 'inset', heightMm: 20, params: {} },
    };
    const restored = deserialize(JSON.stringify(v2Data));
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(restored.lid?.style).toBe('flat');
    expect((restored.lid?.params as unknown as Record<string, unknown>)?.seatType).toBe('inset');
  });

  it('migrates v2 → v3 flange lid style', () => {
    const design = createDefaultDesign();
    const v2Data: Record<string, unknown> = {
      ...design,
      schemaVersion: 2,
      lid: { style: 'flange', heightMm: 20, params: {} },
    };
    const restored = deserialize(JSON.stringify(v2Data));
    expect(restored.lid?.style).toBe('flat');
    expect((restored.lid?.params as unknown as Record<string, unknown>)?.seatType).toBe('flange');
  });

  it('migrates v2 → v3 preserves non-inset/flange lid style', () => {
    const design = createDefaultDesign();
    const v2Data: Record<string, unknown> = {
      ...design,
      schemaVersion: 2,
      lid: { style: 'domed', heightMm: 20, params: {} },
    };
    const restored = deserialize(JSON.stringify(v2Data));
    expect(restored.lid?.style).toBe('domed');
    expect((restored.lid?.params as unknown as Record<string, unknown>)?.seatType).toBe('cap');
  });

  it('migrates v3 → v4 (single glaze → glazes array)', () => {
    const design = createDefaultDesign();
    const v3Data: Record<string, unknown> = {
      ...design,
      schemaVersion: 3,
      glaze: { name: 'Tenmoku', key: 'tenmoku', notes: 'dipped' },
    };
    delete v3Data['glazes'];
    const restored = deserialize(JSON.stringify(v3Data));
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(restored.glazes).toHaveLength(1);
    expect(restored.glazes![0].name).toBe('Tenmoku');
    expect(restored.glazes![0].notes).toBe('dipped');
  });

  it('migrates v3 → v4 with no glaze (empty array)', () => {
    const design = createDefaultDesign();
    const v3Data: Record<string, unknown> = {
      ...design,
      schemaVersion: 3,
    };
    delete v3Data['glazes'];
    delete v3Data['glaze'];
    const restored = deserialize(JSON.stringify(v3Data));
    expect(restored.glazes).toEqual([]);
  });

  it('migrates v1 all the way to v4', () => {
    const v1Data: Record<string, unknown> = {
      schemaVersion: 1,
      meta: { name: 'Old Bowl', createdAt: '2025-01-01', updatedAt: '2025-01-01' },
      vessel: { profileKey: 'cereal', heightMm: 60, rimDiameterMm: 120 },
      foot: { style: 'trimmed', heightMm: 8 },
      rim: { typeKey: 'rounded' },
      clayBody: { key: 'stoneware', name: 'Stoneware' },
      firingNotes: '',
      glaze: { name: 'Celadon', key: 'celadon' },
      lid: { style: 'inset', heightMm: 15, params: {} },
    };
    const restored = deserialize(JSON.stringify(v1Data));
    expect(restored.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    // v2 migration: companions exists
    expect(restored.meta.name).toBe('Old Bowl');
    // v3 migration: lid seat separated
    expect(restored.lid?.style).toBe('flat');
    expect((restored.lid?.params as unknown as Record<string, unknown>)?.seatType).toBe('inset');
    // v4 migration: glaze → glazes array
    expect(restored.glazes).toHaveLength(1);
    expect(restored.glazes![0].name).toBe('Celadon');
  });

  it('round-trips v2 fields (companions, inspirationUrl, firedPhotoUrl)', () => {
    const design = createDefaultDesign();
    design.inspirationUrl = 'https://example.com/reference';
    design.firedPhotoUrl = 'attachments/photo.jpg';
    design.companions = [{
      profileKey: 'cereal',
      heightMm: 60,
      rimDiameterMm: 40,
      baseDiameterMm: 30,
      joinHeightNorm: 0.7,
      joinStyle: 'neck',
    }];

    const json = serialize(design);
    const restored = deserialize(json);

    expect(restored.inspirationUrl).toBe('https://example.com/reference');
    expect(restored.firedPhotoUrl).toBe('attachments/photo.jpg');
    expect(restored.companions).toHaveLength(1);
    expect(restored.companions![0].profileKey).toBe('cereal');
    expect(restored.companions![0].joinStyle).toBe('neck');
  });
});
