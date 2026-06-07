import { create } from 'zustand';
import { squadDealService } from '@/services/squadDealService';
import { squadDealSocket } from '@/services/squadDealSocketService';
import type {
  CreateSquadDealPayload,
  SellerSquadDealAnalytics,
  SquadDeal,
  SquadDealFilters,
  SquadDealPaymentSession,
} from '@/types/squadDeal.types';

interface SquadDealsState {
  deals: SquadDeal[];
  joinedDeals: SquadDeal[];
  sellerDeals: SquadDeal[];
  analytics: SellerSquadDealAnalytics | null;
  filters: SquadDealFilters;
  loading: boolean;
  joining: boolean;
  error: string | null;
  selectedDeal: SquadDeal | null;
  realtimeStarted: boolean;
  fetchDeals: (filters?: SquadDealFilters) => Promise<void>;
  fetchJoinedDeals: () => Promise<void>;
  fetchSellerDeals: () => Promise<void>;
  fetchSellerAnalytics: () => Promise<void>;
  createDeal: (payload: CreateSquadDealPayload) => Promise<SquadDeal>;
  startJoinDeal: (dealId: string) => Promise<SquadDealPaymentSession>;
  confirmJoinDeal: (dealId: string, payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => Promise<SquadDeal>;
  joinDeal: (dealId: string) => Promise<SquadDealPaymentSession>;
  leaveDeal: (_dealId: string) => Promise<void>;
  shareDeal: (dealId: string, platform: string) => Promise<{ deepLink: string; webLink: string }>;
  refreshDeal: (dealId: string, filters?: SquadDealFilters) => Promise<SquadDeal | null>;
  updateRealtimeDeal: (deal: SquadDeal) => void;
  setSelectedDeal: (deal: SquadDeal | null) => void;
  startRealtime: () => Promise<void>;
  stopRealtime: () => void;
  setFilters: (filters: SquadDealFilters) => void;
}

const upsertDeal = (deals: SquadDeal[], deal: SquadDeal) => {
  const exists = deals.some((item) => item.id === deal.id);
  return exists
    ? deals.map((item) => item.id === deal.id ? deal : item)
    : [deal, ...deals];
};

export const useSquadDealsStore = create<SquadDealsState>((set, get) => ({
  deals: [],
  joinedDeals: [],
  sellerDeals: [],
  analytics: null,
  filters: {},
  loading: false,
  joining: false,
  error: null,
  selectedDeal: null,
  realtimeStarted: false,

  fetchDeals: async (filters = get().filters) => {
    set({ loading: true, error: null, filters });
    try {
      const loader = filters.mode === 'nearby'
        ? squadDealService.getNearbyDeals(filters)
        : squadDealService.getDeals(filters);
      const { deals } = await loader;
      set({ deals, loading: false });
    } catch (error: any) {
      set({ error: error?.message ?? 'Unable to load squad deals.', loading: false });
    }
  },

  fetchJoinedDeals: async () => {
    try {
      const { deals } = await squadDealService.getDeals({ mode: 'joined' });
      set({ joinedDeals: deals });
    } catch {
      set({ joinedDeals: [] });
    }
  },

  fetchSellerDeals: async () => {
    const { deals } = await squadDealService.getSellerDeals();
    set({ sellerDeals: deals });
  },

  fetchSellerAnalytics: async () => {
    const { analytics } = await squadDealService.getSellerAnalytics();
    set({ analytics });
  },

  createDeal: async (payload) => {
    const { deal } = await squadDealService.createDeal(payload);
    set((state) => ({
      deals: upsertDeal(state.deals, deal),
      sellerDeals: upsertDeal(state.sellerDeals, deal),
    }));
    return deal;
  },

  startJoinDeal: async (dealId) => {
    set({ joining: true, error: null });
    try {
      return await squadDealService.startJoin(dealId);
    } catch (error: any) {
      set({ error: error?.message ?? 'Unable to join squad deal.' });
      throw error;
    } finally {
      set({ joining: false });
    }
  },

  confirmJoinDeal: async (dealId, payload) => {
    set({ joining: true, error: null });
    try {
      const { deal } = await squadDealService.confirmJoin(dealId, payload);
      get().updateRealtimeDeal(deal);
      set((state) => ({ joinedDeals: upsertDeal(state.joinedDeals, deal) }));
      return deal;
    } catch (error: any) {
      set({ error: error?.message ?? 'Unable to confirm squad deal.' });
      throw error;
    } finally {
      set({ joining: false });
    }
  },

  joinDeal: (dealId) => get().startJoinDeal(dealId),

  leaveDeal: async () => {
    throw new Error('Leaving a paid squad deal is not available after payment authorization.');
  },

  shareDeal: async (dealId, platform) => {
    const result = await squadDealService.shareDeal(dealId, platform);
    await get().refreshDeal(dealId).catch(() => null);
    return result;
  },

  refreshDeal: async (dealId, filters = get().filters) => {
    const { deal } = await squadDealService.getDeal(dealId, filters);
    get().updateRealtimeDeal(deal);
    return deal;
  },

  updateRealtimeDeal: (deal) => {
    set((state) => ({
      deals: upsertDeal(state.deals, deal),
      joinedDeals: deal.is_joined ? upsertDeal(state.joinedDeals, deal) : state.joinedDeals,
      sellerDeals: upsertDeal(state.sellerDeals, deal),
      selectedDeal: state.selectedDeal?.id === deal.id ? deal : state.selectedDeal,
    }));
  },

  setSelectedDeal: (deal) => set({ selectedDeal: deal }),

  startRealtime: async () => {
    if (get().realtimeStarted) return;
    await squadDealSocket.connect();
    const update = get().updateRealtimeDeal;
    ([
      'dealCreated',
      'dealUpdated',
      'dealJoined',
      'dealCompleted',
      'dealExpired',
      'participantJoined',
      'countdownUpdated',
    ] as const).forEach((event) => squadDealSocket.onDealEvent(event, update));
    set({ realtimeStarted: true });
  },

  stopRealtime: () => {
    squadDealSocket.removeAllListeners();
    squadDealSocket.disconnect();
    set({ realtimeStarted: false });
  },

  setFilters: (filters) => set({ filters }),
}));

export const useSquadDealFireCount = () =>
  useSquadDealsStore((state) =>
    state.deals.filter((deal) =>
      deal.status === 'ACTIVE'
      && ['ALMOST_FULL', 'LAST_SPOT', 'EXPIRING_SOON'].includes(deal.state)
    ).length
  );
