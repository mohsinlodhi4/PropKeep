/* Supabase client configuration tests: the client must use only the public key and secure session storage. */
const mockCreateClient = jest.fn(() => ({ auth: { startAutoRefresh: jest.fn(), stopAutoRefresh: jest.fn() } }));
jest.mock('@supabase/supabase-js', () => ({ createClient: mockCreateClient }));

function loadWithEnv(envResult: unknown) {
  jest.resetModules();
  jest.doMock('@/lib/env', () => ({ envResult }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/supabase') as typeof import('@/lib/supabase');
}

beforeEach(() => mockCreateClient.mockClear());

describe('getSupabase', () => {
  it('throws a config AppError instead of creating a client when env is invalid', () => {
    const { getSupabase } = loadWithEnv({ ok: false, problems: ['EXPO_PUBLIC_SUPABASE_URL is not set'] });
    expect(() => getSupabase()).toThrow(expect.objectContaining({ code: 'config' }));
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it('creates one client with the public URL/key and secure persistent sessions', () => {
    const { getSupabase } = loadWithEnv({
      ok: true,
      env: { supabaseUrl: 'http://127.0.0.1:54321', supabasePublishableKey: 'sb_publishable_test' },
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { secureSessionStorage } = require('@/lib/secure-session-storage');

    const first = getSupabase();
    const second = getSupabase();

    expect(first).toBe(second);
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockCreateClient).toHaveBeenCalledWith('http://127.0.0.1:54321', 'sb_publishable_test', {
      auth: {
        storage: secureSessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  });
});
