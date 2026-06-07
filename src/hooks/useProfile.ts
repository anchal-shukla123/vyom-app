import { useQuery } from '@tanstack/react-query';
import { accountService } from '@/services/accountService';

export function useProfile() {
  const dashboard = useQuery({
    queryKey: ['account-dashboard'],
    queryFn: () => accountService.getDashboard(),
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  const addresses = useQuery({
    queryKey: ['profile', 'addresses'],
    queryFn: () => accountService.getAddresses(),
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  return {
    dashboard: dashboard.data?.dashboard ?? null,
    addresses: addresses.data ?? null,
    loading: (dashboard.isLoading && !dashboard.data) || (addresses.isLoading && !addresses.data),
    refreshing: dashboard.isFetching || addresses.isFetching,
    error: dashboard.error instanceof Error ? dashboard.error.message : addresses.error instanceof Error ? addresses.error.message : null,
    refetch: () => Promise.all([dashboard.refetch(), addresses.refetch()]),
  };
}
