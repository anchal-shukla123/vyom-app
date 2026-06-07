import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderWishlistService } from '@/services/orderWishlistService';
import type { DetailedOrder } from '@/types/orderWishlist.types';
import { invalidateCart, invalidateOrders } from '@/utils/invalidateQueries';

export type OrderFilter = 'active' | 'delivered' | 'cancelled' | undefined;

const orderKey = (filter?: OrderFilter) => ['orders', filter ?? 'all'] as const;

export function useOrders(filter?: OrderFilter) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: orderKey(filter),
    queryFn: () => orderWishlistService.getOrders(filter),
    staleTime: 3 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: string) => orderWishlistService.cancelOrder(orderId),
    onMutate: async (orderId) => {
      await queryClient.cancelQueries({ queryKey: ['orders'] });
      const previous = queryClient.getQueriesData<DetailedOrder[]>({ queryKey: ['orders'] });
      previous.forEach(([key, orders]) => {
        if (!orders) return;
        queryClient.setQueryData(key, orders.map((order) => (
          order.id === orderId ? { ...order, status: 'cancelled' } : order
        )));
      });
      return { previous };
    },
    onError: (_err, _orderId, context) => {
      context?.previous.forEach(([key, value]) => queryClient.setQueryData(key, value));
    },
    onSettled: invalidateOrders,
  });

  const reorderMutation = useMutation({
    mutationFn: (orderId: string) => orderWishlistService.reorder(orderId),
    onSuccess: () => {
      invalidateCart();
      invalidateOrders();
    },
  });

  const rateMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: { rating: number; review?: string; productId?: string } }) =>
      orderWishlistService.rateOrder(orderId, payload),
    onSettled: invalidateOrders,
  });

  return {
    orders: query.data ?? [],
    loading: query.isLoading && !query.data,
    refreshing: query.isFetching && Boolean(query.data),
    error: query.error instanceof Error ? query.error.message : null,
    refetch: () => query.refetch(),
    cancelOrder: cancelMutation.mutateAsync,
    reorder: reorderMutation.mutateAsync,
    rateOrder: (orderId: string, payload: { rating: number; review?: string; productId?: string }) =>
      rateMutation.mutateAsync({ orderId, payload }),
  };
}
