/**
 * Post-deploy health check: verifies that the library query pattern works.
 *
 * Creates a test user with two entries, runs the same query the library page
 * uses, verifies both entries are returned in updated_at desc order, then
 * cleans up.
 *
 * Usage:  npx tsx scripts/check-library-query.ts
 */

import {
  createTestUser,
  deleteTestUser,
  insertRow,
  selectRows,
  deleteRows,
} from './supabase-helpers';

const MINIMAL_DESIGN = {
  schemaVersion: 4,
  meta: { name: 'Test', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  vessel: { profileKey: 'fargklar-real', heightMm: 80, rimDiameterMm: 100 },
  clayBody: { key: 'stoneware', name: 'Stoneware' },
  glazes: [],
};

async function main() {
  let userId: string | undefined;
  const entryIds: string[] = [];

  try {
    console.log('Creating test user...');
    userId = await createTestUser();

    console.log('Inserting two entries...');
    const e1 = await insertRow<{ id: string }>('entries', {
      user_id: userId,
      name: 'First Bowl',
      design: MINIMAL_DESIGN,
      updated_at: '2026-01-01T00:00:00Z',
    });
    entryIds.push(e1.id);

    const e2 = await insertRow<{ id: string }>('entries', {
      user_id: userId,
      name: 'Second Bowl',
      design: MINIMAL_DESIGN,
      updated_at: '2026-01-02T00:00:00Z',
    });
    entryIds.push(e2.id);

    console.log('Running library query...');
    const rows = await selectRows<{ id: string; name: string; composed_svg: string | null }>(
      'entries',
      `user_id=eq.${userId}&select=id,name,design,composed_svg,fired_photo_path,forked_from,updated_at&order=updated_at.desc`,
    );

    if (rows.length !== 2) throw new Error(`Expected 2 entries, got ${rows.length}`);
    if (rows[0].name !== 'Second Bowl') throw new Error(`Expected newest first, got "${rows[0].name}"`);
    if (rows[1].name !== 'First Bowl') throw new Error(`Expected oldest second, got "${rows[1].name}"`);

    console.log('Library query health check passed.');
  } catch (err) {
    console.error('FAILED:', (err as Error).message);
    process.exit(1);
  } finally {
    for (const id of entryIds) {
      await deleteRows('entries', `id=eq.${id}`).catch(() => {});
    }
    if (userId) await deleteTestUser(userId);
  }
}

main();
