import api from '@/services/api/axiosInstance';
import { cacheKeys, cacheStorage } from '@/cache/mmkv';
import { queryClient } from '@/lib/queryClient';

export type CacheVersions = {
  productsVersion: number;
  feedVersion: number;
  categoriesVersion: number;
  bannersVersion: number;
  couponsVersion: number;
};

const normalizeVersions = (value: any): CacheVersions => ({
  productsVersion: Number(value?.productsVersion ?? value?.products_version ?? 0),
  feedVersion: Number(value?.feedVersion ?? value?.feed_version ?? 0),
  categoriesVersion: Number(value?.categoriesVersion ?? value?.categories_version ?? 0),
  bannersVersion: Number(value?.bannersVersion ?? value?.banners_version ?? 0),
  couponsVersion: Number(value?.couponsVersion ?? value?.coupons_version ?? 0),
});

export const getLocalCacheVersions = (): CacheVersions => {
  const raw = cacheStorage.getString(cacheKeys.versions);
  if (!raw) return normalizeVersions(null);
  try {
    return normalizeVersions(JSON.parse(raw));
  } catch {
    return normalizeVersions(null);
  }
};

export const saveLocalCacheVersions = (versions: CacheVersions) => {
  cacheStorage.set(cacheKeys.versions, JSON.stringify(versions));
};

export const syncCacheVersionsInBackground = async () => {
  try {
    const response = await api.get('/cache-versions', { cache: false });
    const remote = normalizeVersions(response.data?.data?.versions);
    const local = getLocalCacheVersions();

    if (remote.productsVersion > local.productsVersion) {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'featured'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'for-you'] });
    }
    if (remote.categoriesVersion > local.categoriesVersion) {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    }
    if (remote.feedVersion > local.feedVersion) {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    }

    saveLocalCacheVersions(remote);
  } catch {
    // Cache version checks are intentionally non-blocking.
  }
};
