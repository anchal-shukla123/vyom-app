import { createMMKV } from 'react-native-mmkv';

export const cacheStorage = createMMKV({
  id: 'vyom-cache',
});

export const cacheKeys = {
  queryClient: 'react-query-cache',
  versions: 'cache-versions',
  searchHistory: 'search-history',
} as const;
