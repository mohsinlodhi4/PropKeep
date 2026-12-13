import { envResult } from '@/lib/env';
import { AppError, toAppError } from '@/lib/errors';

export type ConnectionStatus = { reachable: true; checkedAt: Date };

const TIMEOUT_MS = 8_000;

/**
 * Verifies the configured Supabase project is reachable by calling the Auth health endpoint
 * with the public key. Throws AppError on failure — never reports success for a failed call.
 */
export async function checkSupabaseConnection(
  fetchImpl: typeof fetch = fetch,
): Promise<ConnectionStatus> {
  if (!envResult.ok) {
    throw new AppError('config', `Supabase is not configured: ${envResult.problems.join('; ')}`);
  }
  const { supabaseUrl, supabasePublishableKey } = envResult.env;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${supabaseUrl}/auth/v1/health`, {
      headers: { apikey: supabasePublishableKey },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new AppError(
        response.status === 401 ? 'config' : 'network',
        response.status === 401
          ? 'The Supabase key was rejected. Check EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
          : `Supabase responded with HTTP ${response.status}.`,
      );
    }
    return { reachable: true, checkedAt: new Date() };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppError('network', 'Timed out contacting Supabase.', error);
    }
    throw toAppError(error);
  } finally {
    clearTimeout(timer);
  }
}
