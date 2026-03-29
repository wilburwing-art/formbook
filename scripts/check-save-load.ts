/**
 * Post-deploy health check: verifies that saving and loading a design works.
 *
 * Creates a test user, inserts an entry with a minimal design, reads it back,
 * verifies key fields survived the round-trip, then cleans up.
 *
 * Usage:  npx tsx scripts/check-save-load.ts
 */

import {
  createTestUser,
  deleteTestUser,
  insertRow,
  selectRows,
  deleteRows,
} from './supabase-helpers';

const TEST_DESIGN = {
  schemaVersion: 4,
  meta: { name: 'Health Check Bowl', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  vessel: {
    profileKey: 'fargklar-real',
    customPoints: [{ x: 40, y: 0 }, { x: 55, y: 40 }, { x: 50, y: 80 }],
    heightMm: 80,
    rimDiameterMm: 100,
    baseDiameterMm: 50,
    wallThicknessMm: 5,
    floorThicknessMm: 6,
    interiorDepthMm: 70,
  },
  foot: { style: 'trimmed', heightMm: 8, diameterMm: 50, innerDiameterMm: 30 },
  rim: { typeKey: 'rounded', flareMm: 0, lipHeightMm: 2, overHangMm: 0 },
  clayBody: { key: 'stoneware', name: 'Stoneware', shrinkage: 0.12, density: 2.2, firingTempC: 1220, description: 'test' },
  glazes: [],
  firingNotes: 'health check entry',
  lifecycleStage: 'throwing',
  lifecycleHistory: [],
};

interface EntryRow {
  id: string;
  name: string;
  design: typeof TEST_DESIGN;
  lifecycle_stage: string;
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

async function main() {
  let userId: string | undefined;
  let entryId: string | undefined;
  try {
    console.log('Creating test user...');
    userId = await createTestUser();

    console.log('Saving entry...');
    const inserted = await insertRow<EntryRow>('entries', {
      user_id: userId,
      name: TEST_DESIGN.meta.name,
      design: TEST_DESIGN,
      lifecycle_stage: TEST_DESIGN.lifecycleStage,
      lifecycle_history: TEST_DESIGN.lifecycleHistory,
    });
    entryId = inserted.id;

    console.log('Loading entry back...');
    const rows = await selectRows<EntryRow>(
      'entries',
      `id=eq.${entryId}&select=id,name,design,lifecycle_stage`,
    );
    if (rows.length !== 1) throw new Error(`Expected 1 entry, got ${rows.length}`);

    const loaded = rows[0];
    assertEqual('name', loaded.name, TEST_DESIGN.meta.name);
    assertEqual('schemaVersion', loaded.design.schemaVersion, 4);
    assertEqual('profileKey', loaded.design.vessel.profileKey, 'fargklar-real');
    assertEqual('customPoints length', loaded.design.vessel.customPoints.length, 3);
    assertEqual('heightMm', loaded.design.vessel.heightMm, 80);
    assertEqual('wallThicknessMm', loaded.design.vessel.wallThicknessMm, 5);
    assertEqual('clayBody.key', loaded.design.clayBody.key, 'stoneware');
    assertEqual('foot.style', loaded.design.foot.style, 'trimmed');
    assertEqual('rim.typeKey', loaded.design.rim.typeKey, 'rounded');
    assertEqual('lifecycle_stage', loaded.lifecycle_stage, 'throwing');
    assertEqual('firingNotes', loaded.design.firingNotes, 'health check entry');

    console.log('Save/load health check passed.');
  } catch (err) {
    console.error('FAILED:', (err as Error).message);
    process.exit(1);
  } finally {
    if (entryId) await deleteRows('entries', `id=eq.${entryId}`).catch(() => {});
    if (userId) await deleteTestUser(userId);
  }
}

main();
