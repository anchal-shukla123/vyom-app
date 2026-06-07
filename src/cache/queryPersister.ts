import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { cacheKeys, cacheStorage } from './mmkv';

const MAX_CACHE_BYTES = 4 * 1024 * 1024;

export const queryPersister: Persister = {
  persistClient: async (client: PersistedClient) => {
    const serialized = JSON.stringify(client);
    if (serialized.length > MAX_CACHE_BYTES) return;
    cacheStorage.set(cacheKeys.queryClient, serialized);
  },
  restoreClient: async () => {
    const cached = cacheStorage.getString(cacheKeys.queryClient);
    if (!cached) return undefined;

    try {
      return JSON.parse(cached) as PersistedClient;
    } catch {
      cacheStorage.remove(cacheKeys.queryClient);
      return undefined;
    }
  },
  removeClient: async () => {
    cacheStorage.remove(cacheKeys.queryClient);
  },
};
