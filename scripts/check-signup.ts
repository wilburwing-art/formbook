/**
 * Post-deploy health check: verifies that new user signup works end-to-end.
 *
 * Creates a test user, checks that the profile and notification_preferences
 * rows were created by the database triggers, then deletes the test user.
 *
 * Usage:  npx tsx scripts/check-signup.ts
 */

import { createTestUser, deleteTestUser, expectRow } from './supabase-helpers';

async function main() {
  let userId: string | undefined;
  try {
    console.log('Signing up test user...');
    userId = await createTestUser();

    console.log('Checking profiles row...');
    await expectRow('profiles', 'id', userId);

    console.log('Checking notification_preferences row...');
    await expectRow('notification_preferences', 'user_id', userId);

    console.log('Signup health check passed.');
  } catch (err) {
    console.error('FAILED:', (err as Error).message);
    process.exit(1);
  } finally {
    if (userId) await deleteTestUser(userId);
  }
}

main();
