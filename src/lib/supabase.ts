import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { envResult } from '@/lib/env';
import { AppError } from '@/lib/errors';
import { secureSessionStorage } from '@/lib/secure-session-storage';

/**
 * The only place a Supabase client is created. UI code must not import this module directly
 * (enforced by ESLint) — use feature services in src/features/*.
 *
 * Only the publishable (anon) key is used. All authorization is enforced server-side by RLS.
 */
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!envResult.ok) {
    throw new AppError('config', `Supabase is not configured: ${envResult.problems.join('; ')}`);
  }
  if (!client) {
    client = createClient(envResult.env.supabaseUrl, envResult.env.supabasePublishableKey, {
      auth: {
        // Web has no SecureStore; the browser's localStorage is the standard fallback there.
        storage: Platform.OS === 'web' ? undefined : secureSessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

/** Pause token refresh while the app is backgrounded (recommended by Supabase for React Native). */
export function registerAuthAutoRefresh(): () => void {
  if (!envResult.ok || Platform.OS === 'web') return () => {};
  const supabase = getSupabase();
  const onChange = (state: AppStateStatus) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  };
  if (AppState.currentState) onChange(AppState.currentState as AppStateStatus);
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}
