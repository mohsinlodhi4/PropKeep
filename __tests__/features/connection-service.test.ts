jest.mock('@/lib/env', () => ({
  envResult: { ok: true, env: { supabaseUrl: 'http://127.0.0.1:54321', supabasePublishableKey: 'sb_publishable_test' } },
}));

import { checkSupabaseConnection } from '@/features/system/connection-service';

const response = (status: number) => ({ ok: status >= 200 && status < 300, status }) as Response;

describe('checkSupabaseConnection', () => {
  it('calls the auth health endpoint with the public key', async () => {
    const fetchMock = jest.fn().mockResolvedValue(response(200));
    const result = await checkSupabaseConnection(fetchMock);
    expect(result.reachable).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:54321/auth/v1/health',
      expect.objectContaining({ headers: { apikey: 'sb_publishable_test' } }),
    );
  });

  it('reports a rejected key as a configuration error', async () => {
    await expect(checkSupabaseConnection(jest.fn().mockResolvedValue(response(401)))).rejects.toMatchObject({
      code: 'config',
    });
  });

  it('does not report success for server errors', async () => {
    await expect(checkSupabaseConnection(jest.fn().mockResolvedValue(response(503)))).rejects.toMatchObject({
      code: 'network',
      message: 'Supabase responded with HTTP 503.',
    });
  });

  it('maps fetch failures to network errors', async () => {
    await expect(
      checkSupabaseConnection(jest.fn().mockRejectedValue(new TypeError('Network request failed'))),
    ).rejects.toMatchObject({ code: 'network' });
  });
});
