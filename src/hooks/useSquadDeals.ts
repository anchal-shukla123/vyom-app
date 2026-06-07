import { useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { squadDealService } from '@/services/squadDealService';
import { useSquadDealsStore } from '@/store/squadDealsStore';
import type { SquadDealFilters } from '@/types/squadDeal.types';

const squadDealKeys = {
  all: ['squad-deals'] as const,
  list: (filters: SquadDealFilters) => [...squadDealKeys.all, 'list', filters] as const,
  detail: (id?: string, filters: SquadDealFilters = {}) => [...squadDealKeys.all, 'detail', id, filters] as const,
  seller: ['squad-deals', 'seller'] as const,
  analytics: ['squad-deals', 'seller', 'analytics'] as const,
};

const normalizeFilters = (filters: SquadDealFilters = {}): SquadDealFilters => ({
  category: filters.category,
  search: filters.search,
  latitude: filters.latitude ?? null,
  longitude: filters.longitude ?? null,
  radiusKm: filters.radiusKm,
  mode: filters.mode ?? 'all',
});

export function useSquadDeals(filters: SquadDealFilters = {}) {
  const queryClient = useQueryClient();
  const normalized = normalizeFilters(filters);
  const setFilters = useSquadDealsStore((state) => state.setFilters);
  const updateRealtimeDeal = useSquadDealsStore((state) => state.updateRealtimeDeal);
  const startRealtime = useSquadDealsStore((state) => state.startRealtime);
  const storeDeals = useSquadDealsStore((state) => state.deals);

  const query = useQuery({
    queryKey: squadDealKeys.list(normalized),
    queryFn: async () => {
      const result = normalized.mode === 'nearby'
        ? await squadDealService.getNearbyDeals(normalized)
        : await squadDealService.getDeals(normalized);
      return result.deals;
    },
  });

  useEffect(() => {
    if (!query.data) return;
    query.data.forEach(updateRealtimeDeal);
  }, [query.data, updateRealtimeDeal]);

  useFocusEffect(
    useCallback(() => {
      setFilters(normalized);
      void startRealtime();
      void queryClient.invalidateQueries({ queryKey: squadDealKeys.list(normalized) });
    }, [normalized.category, normalized.latitude, normalized.longitude, normalized.mode, normalized.radiusKm, normalized.search, queryClient, setFilters, startRealtime])
  );

  return {
    deals: storeDeals.length ? storeDeals : query.data ?? [],
    loading: query.isLoading || query.isFetching,
    error: query.error ? (query.error as Error).message : null,
    refetch: async () => { await query.refetch(); },
  };
}

export function useNearbySquadDeals(filters: SquadDealFilters = {}) {
  return useSquadDeals({ ...filters, mode: 'nearby' });
}

export function useSellerSquadDeals() {
  const queryClient = useQueryClient();
  const sellerDeals = useSquadDealsStore((state) => state.sellerDeals);
  const updateRealtimeDeal = useSquadDealsStore((state) => state.updateRealtimeDeal);

  const dealsQuery = useQuery({
    queryKey: squadDealKeys.seller,
    queryFn: async () => (await squadDealService.getSellerDeals()).deals,
  });
  const analyticsQuery = useQuery({
    queryKey: squadDealKeys.analytics,
    queryFn: async () => (await squadDealService.getSellerAnalytics()).analytics,
  });

  useEffect(() => {
    if (!dealsQuery.data) return;
    dealsQuery.data.forEach(updateRealtimeDeal);
  }, [dealsQuery.data, updateRealtimeDeal]);

  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: squadDealKeys.seller });
      void queryClient.invalidateQueries({ queryKey: squadDealKeys.analytics });
    }, [queryClient])
  );

  return {
    deals: sellerDeals.length ? sellerDeals : dealsQuery.data ?? [],
    analytics: analyticsQuery.data ?? null,
    loading: dealsQuery.isLoading || analyticsQuery.isLoading,
    error: dealsQuery.error
      ? (dealsQuery.error as Error).message
      : analyticsQuery.error
        ? (analyticsQuery.error as Error).message
        : null,
    refetch: async () => {
      await Promise.all([dealsQuery.refetch(), analyticsQuery.refetch()]);
    },
  };
}

export function useSquadDeal(id?: string, filters: SquadDealFilters = {}) {
  const normalized = normalizeFilters(filters);
  const selectedDeal = useSquadDealsStore((state) => state.selectedDeal);
  const setSelectedDeal = useSquadDealsStore((state) => state.setSelectedDeal);
  const updateRealtimeDeal = useSquadDealsStore((state) => state.updateRealtimeDeal);

  const query = useQuery({
    queryKey: squadDealKeys.detail(id, normalized),
    enabled: Boolean(id),
    queryFn: async () => (await squadDealService.getDeal(String(id), normalized)).deal,
    initialData: selectedDeal?.id === id ? selectedDeal : undefined,
  });

  useEffect(() => {
    if (!query.data) return;
    setSelectedDeal(query.data);
    updateRealtimeDeal(query.data);
  }, [query.data, setSelectedDeal, updateRealtimeDeal]);

  return {
    deal: query.data ?? null,
    loading: query.isLoading || query.isFetching,
    error: query.error ? (query.error as Error).message : null,
    refetch: async () => {
      const result = await query.refetch();
      return result.data ?? null;
    },
  };
}

export function useJoinSquadDeal() {
  const queryClient = useQueryClient();
  const updateRealtimeDeal = useSquadDealsStore((state) => state.updateRealtimeDeal);

  const startMutation = useMutation({
    mutationFn: (dealId: string) => squadDealService.startJoin(dealId),
  });
  const confirmMutation = useMutation({
    mutationFn: ({ dealId, payload }: {
      dealId: string;
      payload: {
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
      };
    }) => squadDealService.confirmJoin(dealId, payload),
    onSuccess: ({ deal }) => {
      updateRealtimeDeal(deal);
      void queryClient.invalidateQueries({ queryKey: squadDealKeys.all });
    },
  });

  return {
    startJoinDeal: (dealId: string) => startMutation.mutateAsync(dealId),
    confirmJoinDeal: async (dealId: string, payload: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }) => {
      const result = await confirmMutation.mutateAsync({ dealId, payload });
      return result.deal;
    },
    joining: startMutation.isPending || confirmMutation.isPending,
  };
}
