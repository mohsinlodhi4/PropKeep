import { looksLikePrivilegedKey, parseEnv } from '@/lib/env';

/** Builds an unsigned JWT-shaped string with the given payload (test fixture only). */
function fakeJwt(payload: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const VALID_URL = 'http://127.0.0.1:54321';
const PUBLISHABLE_KEY = 'sb_publishable_test_only_key';

describe('parseEnv', () => {
  it('accepts a valid URL and publishable key and trims trailing slashes', () => {
    expect(parseEnv({ EXPO_PUBLIC_SUPABASE_URL: `${VALID_URL}/`, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY })).toEqual({
      ok: true,
      env: { supabaseUrl: VALID_URL, supabasePublishableKey: PUBLISHABLE_KEY },
    });
  });

  it('accepts a legacy anon JWT', () => {
    const result = parseEnv({ EXPO_PUBLIC_SUPABASE_URL: VALID_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: fakeJwt({ role: 'anon' }) });
    expect(result.ok).toBe(true);
  });

  it('reports every missing variable', () => {
    const result = parseEnv({});
    expect(result).toEqual({
      ok: false,
      problems: ['EXPO_PUBLIC_SUPABASE_URL is not set', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set'],
    });
  });

  it('treats blank values as missing', () => {
    const result = parseEnv({ EXPO_PUBLIC_SUPABASE_URL: '  ', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' });
    expect(result.ok).toBe(false);
  });

  it('rejects non-http URLs', () => {
    const result = parseEnv({ EXPO_PUBLIC_SUPABASE_URL: 'ftp://example.test', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY });
    expect(result).toEqual({ ok: false, problems: ['EXPO_PUBLIC_SUPABASE_URL must be an http(s) URL'] });
  });

  it.each([
    ['legacy service-role JWT', fakeJwt({ role: 'service_role' })],
    ['new secret key', 'sb_secret_test_only_value'],
  ])('refuses to start with a %s', (_label, key) => {
    const result = parseEnv({ EXPO_PUBLIC_SUPABASE_URL: VALID_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.problems[0]).toMatch(/privileged/);
  });
});

describe('looksLikePrivilegedKey', () => {
  it('ignores malformed tokens', () => {
    expect(looksLikePrivilegedKey('a.b.c')).toBe(false);
    expect(looksLikePrivilegedKey('not-a-jwt')).toBe(false);
  });
});
