import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

// Kept well under SecureStore's 2048-byte limit to account for multi-byte UTF-8 (Arabic) payloads.
const CHUNK_CHAR_LIMIT = 700;

function sanitizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function metaKey(base: string): string {
  return `${base}.__chunks`;
}

function chunkKey(base: string, index: number): string {
  return `${base}.__${index}`;
}

export const secureStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      try {
        return globalThis.localStorage?.getItem(name) ?? null;
      } catch {
        return null;
      }
    }

    const base = sanitizeKey(name);
    const countRaw = await SecureStore.getItemAsync(metaKey(base));
    if (countRaw) {
      const count = parseInt(countRaw, 10);
      if (!Number.isNaN(count) && count > 0) {
        const parts = await Promise.all(
          Array.from({ length: count }, (_, idx) =>
            SecureStore.getItemAsync(chunkKey(base, idx))
          )
        );
        if (parts.some((p) => p == null)) {
          return null;
        }
        return parts.join('');
      }
    }

    return SecureStore.getItemAsync(base);
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.setItem(name, value);
      } catch {
        // Ignore storage quota errors on web preview.
      }
      return;
    }

    const base = sanitizeKey(name);
    const prevCountRaw = await SecureStore.getItemAsync(metaKey(base));
    const prevCount = prevCountRaw ? parseInt(prevCountRaw, 10) : 0;

    if (value.length <= CHUNK_CHAR_LIMIT) {
      await SecureStore.setItemAsync(base, value);
      if (prevCount > 0) {
        await SecureStore.deleteItemAsync(metaKey(base));
        await Promise.all(
          Array.from({ length: prevCount }, (_, idx) =>
            SecureStore.deleteItemAsync(chunkKey(base, idx))
          )
        );
      }
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_CHAR_LIMIT) {
      chunks.push(value.slice(i, i + CHUNK_CHAR_LIMIT));
    }

    await Promise.all(
      chunks.map((chunk, idx) =>
        SecureStore.setItemAsync(chunkKey(base, idx), chunk)
      )
    );
    await SecureStore.setItemAsync(metaKey(base), String(chunks.length));
    await SecureStore.deleteItemAsync(base);

    if (prevCount > chunks.length) {
      await Promise.all(
        Array.from({ length: prevCount - chunks.length }, (_, offset) =>
          SecureStore.deleteItemAsync(chunkKey(base, chunks.length + offset))
        )
      );
    }
  },

  removeItem: async (name: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.removeItem(name);
      } catch {
        // Ignore on web.
      }
      return;
    }

    const base = sanitizeKey(name);
    const prevCountRaw = await SecureStore.getItemAsync(metaKey(base));
    const prevCount = prevCountRaw ? parseInt(prevCountRaw, 10) : 0;

    await SecureStore.deleteItemAsync(base);
    if (prevCount > 0) {
      await SecureStore.deleteItemAsync(metaKey(base));
      await Promise.all(
        Array.from({ length: prevCount }, (_, idx) =>
          SecureStore.deleteItemAsync(chunkKey(base, idx))
        )
      );
    }
  },
};
