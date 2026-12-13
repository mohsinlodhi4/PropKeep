import type { Session } from '@supabase/supabase-js';

import { envResult } from '@/lib/env';
import { toAppError } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';

export async function getCurrentSession(): Promise<Session | null> {
  if (!envResult.ok) return null;
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw toAppError(error);
  return data.session;
}

/** Subscribes to sign-in / sign-out / token refresh. Returns an unsubscribe function. */
export function onSessionChange(listener: (session: Session | null) => void): () => void {
  if (!envResult.ok) return () => {};
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) => listener(session));
  return () => data.subscription.unsubscribe();
}
