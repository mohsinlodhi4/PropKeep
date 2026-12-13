import * as SecureStore from 'expo-secure-store';

import { CHUNK_SIZE, secureSessionStorage } from '@/lib/secure-session-storage';

const backing = (SecureStore as unknown as { __store: Map<string, string> }).__store;
const KEY = 'sb-127-auth-token';

beforeEach(() => backing.clear());

describe('secureSessionStorage', () => {
  it('returns null when nothing is stored', async () => {
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('round-trips a small value', async () => {
    await secureSessionStorage.setItem(KEY, '{"a":1}');
    expect(await secureSessionStorage.getItem(KEY)).toBe('{"a":1}');
  });

  it('splits large sessions into chunks below the SecureStore limit', async () => {
    const big = 'x'.repeat(CHUNK_SIZE * 3 + 7);
    await secureSessionStorage.setItem(KEY, big);
    expect(await secureSessionStorage.getItem(KEY)).toBe(big);
    for (const value of backing.values()) expect(value.length).toBeLessThanOrEqual(CHUNK_SIZE);
    expect(backing.get(`${KEY}.chunks`)).toBe('4');
  });

  it('removes stale chunks when a session shrinks', async () => {
    await secureSessionStorage.setItem(KEY, 'y'.repeat(CHUNK_SIZE * 3));
    await secureSessionStorage.setItem(KEY, 'short');
    expect(await secureSessionStorage.getItem(KEY)).toBe('short');
    expect(backing.has(`${KEY}.1`)).toBe(false);
    expect(backing.has(`${KEY}.2`)).toBe(false);
  });

  it('removeItem deletes manifest and all chunks', async () => {
    await secureSessionStorage.setItem(KEY, 'z'.repeat(CHUNK_SIZE * 2));
    await secureSessionStorage.removeItem(KEY);
    expect(backing.size).toBe(0);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('treats a missing chunk as no session instead of returning a corrupted value', async () => {
    await secureSessionStorage.setItem(KEY, 'w'.repeat(CHUNK_SIZE * 2));
    backing.delete(`${KEY}.1`);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('sanitises keys to SecureStore-safe characters', async () => {
    await secureSessionStorage.setItem('sb:weird/key', 'v');
    expect([...backing.keys()].every((k) => /^[A-Za-z0-9._-]+$/.test(k))).toBe(true);
    expect(await secureSessionStorage.getItem('sb:weird/key')).toBe('v');
  });
});
