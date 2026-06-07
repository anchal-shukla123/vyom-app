import { useCallback, useMemo } from 'react';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { productService } from '@/services/productService';
import { Product, ProductSort } from '@/types/product.types';

export function useFeaturedProducts(
  limit = 8,
  enabled = true,
  location: { latitude?: number | null; longitude?: number | null } = {}
) {
  const { latitude = null, longitude = null } = location;
  const query = useQuery({
    queryKey: ['products', 'featured', limit, latitude, longitude],
    queryFn: () => productService.getFeatured(limit, { latitude, longitude }),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return {
    products: query.data?.products ?? [],
    loading: query.isLoading && !query.data,
    refreshing: query.isFetching && Boolean(query.data),
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
  };
}

export function useForYouProducts(params: {
  latitude?: number | null;
  longitude?: number | null;
  limit?: number;
  enabled?: boolean;
} = {}) {
  const { latitude = null, longitude = null, limit = 12, enabled = true } = params;
  const query = useQuery({
    queryKey: ['products', 'for-you', limit, latitude, longitude],
    queryFn: () => productService.getForYou({ latitude, longitude, limit }),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return {
    products: query.data?.products ?? [],
    loading: query.isLoading && !query.data,
    refreshing: query.isFetching && Boolean(query.data),
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
  };
}

export function useProducts(params: {
  category?: string;
  search?: string;
  sort?: ProductSort;
  pageSize?: number;
  latitude?: number | null;
  longitude?: number | null;
  enabled?: boolean;
} = {}) {
  const {
    category = 'all',
    search = '',
    sort = 'newest',
    pageSize = 12,
    latitude = null,
    longitude = null,
    enabled = true,
  } = params;
  const cleanSearch = search.trim();
  const query = useInfiniteQuery({
    queryKey: ['products', { category, search: cleanSearch, sort, pageSize, latitude, longitude }],
    queryFn: ({ pageParam = 0 }) => productService.getProducts({
      category: category === 'all' ? undefined : category,
      search: cleanSearch || undefined,
      sort,
      limit: pageSize,
      offset: pageParam,
      latitude,
      longitude,
    }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const count = lastPage.products?.length ?? 0;
      return count >= pageSize ? pages.reduce((sum, page) => sum + (page.products?.length ?? 0), 0) : undefined;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const products = useMemo(
    () => query.data?.pages.flatMap((page) => page.products ?? []) ?? [],
    [query.data]
  );
  const loadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
  }, [query]);

  return {
    products,
    loading: query.isLoading && !query.data,
    loadingMore: query.isFetchingNextPage,
    refreshing: query.isFetching && !query.isFetchingNextPage && Boolean(query.data),
    hasMore: Boolean(query.hasNextPage),
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
    loadMore,
  };
}

export function useCategories() {
  const query = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.getCategories(),
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return {
    categories: query.data?.categories?.length ? query.data.categories : ['all'],
    loading: query.isLoading && !query.data,
    refreshing: query.isFetching && Boolean(query.data),
  };
}
