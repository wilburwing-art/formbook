import type { PotteryDesign } from '../geometry/types';

export const CURRENT_SCHEMA_VERSION = 6;

const KNOWN_KEYS = new Set<string>([
  'schemaVersion',
  'id',
  'userId',
  'meta',
  'vessel',
  'foot',
  'rim',
  'lid',
  'handle',
  'spout',
  'insert',
  'setConfig',
  'clayBody',
  'glazes',
  'firingSchedule',
  'firingNotes',
  'companions',
  'inspirationUrl',
  'firedPhotoUrl',
  'firedPhotos',
  'inspoPhotos',
  'forkedFrom',
  'lifecycleStage',
  'tags',
  'lifecycleHistory',
  '_unknown',
]);

const migrations: Record<number, (d: unknown) => unknown> = {
  // v1 → v2: add companions, inspirationUrl, firedPhotoUrl fields
  2: (d: unknown) => {
    const obj = d as Record<string, unknown>;
    if (!('companions' in obj)) obj.companions = undefined;
    if (!('inspirationUrl' in obj)) obj.inspirationUrl = undefined;
    if (!('firedPhotoUrl' in obj)) obj.firedPhotoUrl = undefined;
    obj.schemaVersion = 2;
    return obj;
  },
  // v2 → v3: separate lid shape from seating method
  3: (d: unknown) => {
    const obj = d as Record<string, unknown>;
    if (obj.lid && typeof obj.lid === 'object') {
      const lid = obj.lid as Record<string, unknown>;
      const oldStyle = lid.style as string;
      const params = (lid.params ?? {}) as Record<string, unknown>;

      if (oldStyle === 'inset') {
        lid.style = 'flat';
        params.seatType = 'inset';
      } else if (oldStyle === 'flange') {
        lid.style = 'flat';
        params.seatType = 'flange';
      } else {
        params.seatType = params.seatType ?? 'cap';
      }

      if (!('galleryDepthMm' in params)) params.galleryDepthMm = 5;
      if (!('flangeDepthMm' in params)) params.flangeDepthMm = 8;
      lid.params = params;
    }
    obj.schemaVersion = 3;
    return obj;
  },
  // v3 → v4: single glaze → glazes array with per-glaze notes
  4: (d: unknown) => {
    const obj = d as Record<string, unknown>;
    if ('glaze' in obj && obj.glaze != null) {
      const old = obj.glaze as Record<string, unknown>;
      obj.glazes = [{ ...old, notes: (old.notes as string) ?? '' }];
    } else {
      obj.glazes = [];
    }
    delete obj.glaze;
    obj.schemaVersion = 4;
    return obj;
  },
  // v4 → v5: add inspoPhotos field
  5: (d: unknown) => {
    const obj = d as Record<string, unknown>;
    if (!('inspoPhotos' in obj)) obj.inspoPhotos = undefined;
    obj.schemaVersion = 5;
    return obj;
  },
  // v5 → v6: add tags field
  6: (d: unknown) => {
    const obj = d as Record<string, unknown>;
    if (!('tags' in obj)) obj.tags = undefined;
    obj.schemaVersion = 6;
    return obj;
  },
};

export function serialize(design: PotteryDesign): string {
  const { _unknown, ...rest } = design;
  return JSON.stringify({
    ...(_unknown ?? {}),
    ...rest,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });
}

export function deserialize(raw: string): PotteryDesign {
  const parsed = JSON.parse(raw);
  let version = parsed.schemaVersion ?? 0;
  let data = parsed;

  // Run migrations
  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = migrations[version + 1];
    if (migrate) {
      data = migrate(data);
    }
    version++;
  }

  // Collect unknown fields
  const unknown: Record<string, unknown> = {};
  for (const key of Object.keys(data)) {
    if (!KNOWN_KEYS.has(key)) {
      unknown[key] = data[key];
    }
  }

  data.schemaVersion = CURRENT_SCHEMA_VERSION;
  if (Object.keys(unknown).length > 0) {
    data._unknown = unknown;
  }

  return data as PotteryDesign;
}
