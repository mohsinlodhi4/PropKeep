/**
 * Integration-test helpers: real HTTP calls to the LOCAL Supabase stack.
 * Keys are read at runtime from `npx supabase status` (never committed, never EXPO_PUBLIC_*).
 * Every user created here is synthetic and deleted again in `cleanup()`.
 */
import { randomBytes, randomUUID } from 'node:crypto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- shared CommonJS helper also used by dev scripts
const { getLocalSupabase } = require('../../scripts/lib/local-supabase.cjs') as {
  getLocalSupabase: () => { apiUrl: string; publishableKey: string; secretKey: string };
};

export type Client = SupabaseClient<Database>;

const local = getLocalSupabase();
const noPersist = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Privileged client for fixture setup/cleanup only — bypasses RLS. */
export const admin: Client = createClient<Database>(local.apiUrl, local.secretKey, noPersist);

/** A client with no session, like the app before sign-in. */
export function anonClient(): Client {
  return createClient<Database>(local.apiUrl, local.publishableKey, noPersist);
}

export type TestUser = { id: string; email: string; client: Client };

const createdUserIds = new Set<string>();

export function uniqueEmail(label: string): string {
  return `${label}-${randomUUID()}@int.test`;
}

export function randomPassword(): string {
  return randomBytes(18).toString('base64url');
}

/** Tracks a user created outside `createSignedInUser` (e.g. via signUp) for cleanup. */
export function trackUser(id: string): void {
  createdUserIds.add(id);
}

/** Creates a confirmed user through the admin API and signs them in through the public API. */
export async function createSignedInUser(label: string, fullName = `${label} (int test)`): Promise<TestUser> {
  const email = uniqueEmail(label);
  const password = randomPassword();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) throw error ?? new Error('createUser returned no user');
  createdUserIds.add(data.user.id);

  const client = anonClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, email, client };
}

/** Deletes organizations created by test users, then the users (profiles/memberships cascade). */
export async function cleanup(): Promise<void> {
  const ids = [...createdUserIds];
  if (ids.length === 0) return;
  const { error: orgError } = await admin.from('organizations').delete().in('created_by', ids);
  if (orgError) throw orgError;
  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw error;
    createdUserIds.delete(id);
  }
}
