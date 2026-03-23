import type { PotteryDesign } from '../geometry/types';

export const CURRENT_SCHEMA_VERSION = 2;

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
  'glaze',
  'firingSchedule',
  'firingNotes',
  'companions',
  'inspirationUrl',
  'firedPhotoUrl',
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
