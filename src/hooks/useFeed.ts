import { useCallback, useMemo } from 'react';
import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { FeedPost } from '@/types/feed.types';

type FetchFn = (limit: number, cursor?: string) => Promise<FeedPost[]>;

export function useFeed(fetchFn: FetchFn, limit = 20) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ['feed', fetchFn.name || 'anonymous', limit] as const, [fetchFn, limit]);
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchFn(limit, pageParam || undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.length < limit) return undefined;
      return lastPage[lastPage.length - 1]?.saved_at ?? lastPage[lastPage.length - 1]?.created_at;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const posts = useMemo(
    () => query.data?.pages.flatMap((page) => page) ?? [],
    [query.data]
  );

  const refresh = useCallback(() => query.refetch(), [query]);
  const loadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
  }, [query]);
  const load = useCallback((reset = false) => {
    if (reset) return query.refetch();
    return query.fetchNextPage();
  }, [query]);
  const removePost = useCallback((postId: string) => {
    queryClient.setQueryData<any>(queryKey, (current) => {
      if (!current?.pages) return current;
      return {
        ...current,
        pages: current.pages.map((page: FeedPost[]) => page.filter((post) => post.id !== postId)),
      };
    });
  }, [queryClient, queryKey]);

  return {
    posts,
    loading: query.isLoading && !query.data,
    refreshing: query.isFetching && !query.isFetchingNextPage && Boolean(query.data),
    hasMore: Boolean(query.hasNextPage),
    error: query.error instanceof Error ? query.error.message : null,
    refresh,
    loadMore,
    load,
    removePost,
  };
}
