import { z } from 'zod';

/**
 * Client configuration. Values prefixed EXPO_PUBLIC_ are inlined into the bundle at build time,
 * so they must be referenced statically (process.env.EXPO_PUBLIC_X), never via dynamic lookup.
 */
export type AppEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

export type EnvResult = { ok: true; env: AppEnv } | { ok: false; problems: string[] };

/** Detects privileged keys that must never ship in the app (legacy JWT service_role or new sb_secret_ keys). */
export function looksLikePrivilegedKey(key: string): boolean {
  // eslint-disable-next-line no-restricted-syntax -- detecting (not using) a secret-key prefix so it can be rejected
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3 || !parts[1]) return false;
  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as { role?: unknown };
    // eslint-disable-next-line no-restricted-syntax -- detecting (not using) a service-role JWT so it can be rejected
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z
    .string({ error: 'EXPO_PUBLIC_SUPABASE_URL is not set' })
    .trim()
    .min(1, 'EXPO_PUBLIC_SUPABASE_URL is not set')
    .pipe(z.url({ protocol: /^https?$/, error: 'EXPO_PUBLIC_SUPABASE_URL must be an http(s) URL' })),
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string({ error: 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set' })
    .trim()
    .min(1, 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set')
    .refine((key) => !looksLikePrivilegedKey(key), {
      error: 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is a privileged (service-role/secret) key. Use the publishable/anon key.',
    }),
});

export function parseEnv(raw: Record<string, string | undefined>): EnvResult {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    return { ok: false, problems: result.error.issues.map((issue) => issue.message) };
  }
  return {
    ok: true,
    env: {
      supabaseUrl: result.data.EXPO_PUBLIC_SUPABASE_URL.replace(/\/+$/, ''),
      supabasePublishableKey: result.data.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    },
  };
}

/** Parsed once at startup from statically-referenced public variables. */
export const envResult: EnvResult = parseEnv({
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
