/**
 * Shared helpers for health check scripts.
 * Loads .env.local and provides typed Supabase fetch wrappers.
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env.local into process.env (no dotenv dependency)
const envPath = resolve(__dirname, '..', '.env.local');
const lines = readFileSync(envPath, 'utf-8').split('\n');
for (const line of lines) {
  const match = line.match(/^([A-Z_]+)=(.+)$/);
  if (match) process.env[match[1]] = match[2];
}

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

export const serviceHeaders = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
};

/** Create a test user via the admin API. Returns the user ID. */
export async function createTestUser(): Promise<string> {
  const email = `formbook-healthcheck-${Date.now()}@test.invalid`;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: serviceHeaders,
    body: JSON.stringify({ email, password: 'healthcheck-temp-pw-123', email_confirm: true }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Create user failed: ${body.msg ?? JSON.stringify(body)}`);
  return body.id;
}

/** Delete a test user (cascades to profiles, entries, etc). */
export async function deleteTestUser(userId: string): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: serviceHeaders,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    console.warn(`Warning: failed to delete test user ${userId}:`, body);
  }
}

/** Assert a row exists in a table. */
export async function expectRow(
  table: string,
  column: string,
  value: string,
): Promise<void> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${table}?${column}=eq.${value}&select=${column}`,
    { headers: serviceHeaders },
  );
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`${table} row not found where ${column}=${value}`);
  }
}

/** Insert a row via PostgREST. Returns the inserted row. */
export async function insertRow<T>(table: string, data: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...serviceHeaders, Prefer: 'return=representation' },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Insert into ${table} failed: ${JSON.stringify(body)}`);
  return Array.isArray(body) ? body[0] : body;
}

/** Select rows via PostgREST. */
export async function selectRows<T>(table: string, query: string): Promise<T[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: serviceHeaders,
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Select from ${table} failed: ${JSON.stringify(body)}`);
  return body;
}

/** Delete rows via PostgREST. */
export async function deleteRows(table: string, query: string): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    method: 'DELETE',
    headers: serviceHeaders,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Delete from ${table} failed: ${JSON.stringify(body)}`);
  }
}
