import * as SecureStore from 'expo-secure-store';

/**
 * Supabase auth storage backed by Android Keystore-encrypted SecureStore (ADR-017).
 *
 * SecureStore values can be size-limited on some Android versions, while a Supabase session
 * (access + refresh token + user JSON) is often > 2 KB. Values are therefore split into chunks
 * and a small manifest records how many chunks exist.
 */
export const CHUNK_SIZE = 1800;

// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
function safeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

const manifestKey = (key: string) => `${safeKey(key)}.chunks`;
const chunkKey = (key: string, index: number) => `${safeKey(key)}.${index}`;

async function readChunkCount(key: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(manifestKey(key));
  const count = raw === null ? 0 : Number.parseInt(raw, 10);
  return Number.isInteger(count) && count > 0 ? count : 0;
}

export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const count = await readChunkCount(key);
    if (count === 0) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(chunkKey(key, i));
      // A missing chunk means a corrupted/partial write: treat as signed out rather than returning garbage.
      if (part === null) return null;
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    const previousCount = await readChunkCount(key);
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    if (chunks.length === 0) chunks.push('');

    for (let i = 0; i < chunks.length; i += 1) {
      await SecureStore.setItemAsync(chunkKey(key, i), chunks[i] ?? '');
    }
    await SecureStore.setItemAsync(manifestKey(key), String(chunks.length));
    for (let i = chunks.length; i < previousCount; i += 1) {
      await SecureStore.deleteItemAsync(chunkKey(key, i));
    }
  },

  async removeItem(key: string): Promise<void> {
    const count = await readChunkCount(key);
    await SecureStore.deleteItemAsync(manifestKey(key));
    for (let i = 0; i < count; i += 1) {
      await SecureStore.deleteItemAsync(chunkKey(key, i));
    }
  },
};
