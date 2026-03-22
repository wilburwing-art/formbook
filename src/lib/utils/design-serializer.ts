import type { PotteryDesign } from '../geometry/types';

export const CURRENT_SCHEMA_VERSION = 1;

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
  'firingNotes',
  '_unknown',
]);

const migrations: Record<number, (d: unknown) => unknown> = {
  // Add migrations here as schema evolves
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
