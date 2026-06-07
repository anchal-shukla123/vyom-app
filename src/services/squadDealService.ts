import api from '@/services/api/axiosInstance';
import type {
  CreateSquadDealPayload,
  SellerSquadDealAnalytics,
  SquadDeal,
  SquadDealFilters,
  SquadDealPaymentSession,
} from '@/types/squadDeal.types';

const getMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback;

const paramsFromFilters = (filters: SquadDealFilters = {}) => ({
  category: filters.category,
  search: filters.search,
  latitude: filters.latitude,
  longitude: filters.longitude,
  radiusKm: filters.radiusKm,
  mode: filters.mode,
});

export const squadDealService = {
  async getDeals(filters: SquadDealFilters = {}): Promise<{ deals: SquadDeal[] }> {
    try {
      const response = await api.get('/squad-deals', { params: paramsFromFilters(filters), cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load squad deals.'));
    }
  },

  async getNearbyDeals(filters: SquadDealFilters = {}): Promise<{ deals: SquadDeal[] }> {
    try {
      const response = await api.get('/squad-deals/nearby', { params: paramsFromFilters(filters), cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load nearby squad deals.'));
    }
  },

  async getDeal(id: string, filters: SquadDealFilters = {}): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.get(`/squad-deals/${id}`, { params: paramsFromFilters(filters), cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load this squad deal.'));
    }
  },

  async createDeal(payload: CreateSquadDealPayload): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.post('/squad-deals', payload);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to create squad deal.'));
    }
  },

  async startJoin(id: string): Promise<SquadDealPaymentSession> {
    try {
      const response = await api.post(`/squad-deals/${id}/join`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to start squad deal payment.'));
    }
  },

  async confirmJoin(id: string, payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.post(`/squad-deals/${id}/join`, payload);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to confirm squad deal payment.'));
    }
  },

  async shareDeal(id: string, platform: string): Promise<{ deepLink: string; webLink: string }> {
    try {
      const response = await api.post(`/squad-deals/${id}/share`, { platform });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to share squad deal.'));
    }
  },

  async pauseDeal(id: string): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.post(`/squad-deals/${id}/pause`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to pause squad deal.'));
    }
  },

  async resumeDeal(id: string): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.post(`/squad-deals/${id}/resume`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to resume squad deal.'));
    }
  },

  async cancelDeal(id: string, reason?: string): Promise<{ deal: SquadDeal }> {
    try {
      const response = await api.post(`/squad-deals/${id}/cancel`, { reason });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to cancel squad deal.'));
    }
  },

  async getSellerDeals(): Promise<{ deals: SquadDeal[] }> {
    try {
      const response = await api.get('/seller/squad-deals', { cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load seller squad deals.'));
    }
  },

  async getSellerAnalytics(): Promise<{ analytics: SellerSquadDealAnalytics }> {
    try {
      const response = await api.get('/seller/squad-deals/analytics', { cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load squad deal analytics.'));
    }
  },
};
