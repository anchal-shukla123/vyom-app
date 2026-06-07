import api from '@/services/api/axiosInstance';
import {
  LivestreamAgoraToken,
  LivestreamMessage,
  LivestreamOrderPayload,
  LivestreamSession,
} from '@/types/livestream.types';

const getApiErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

export const livestreamService = {
  async getLiveSessions(params?: {
    limit?: number;
    sellerId?: string;
    status?: 'live' | 'scheduled' | 'ended' | 'all';
  }): Promise<LivestreamSession[]> {
    try {
      const response = await api.get('/livestream/sessions', { params });
      return response.data.data.sessions ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getSession(sessionId: string): Promise<LivestreamSession> {
    try {
      const response = await api.get(`/livestream/sessions/${sessionId}`);
      return response.data.data.session;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async createSession(payload: {
    title: string;
    productId?: string | null;
    thumbnail?: string | null;
  }): Promise<LivestreamSession> {
    try {
      const response = await api.post('/livestream/sessions', payload);
      return response.data.data.session;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async endSession(sessionId: string): Promise<LivestreamSession> {
    try {
      const response = await api.post(`/livestream/sessions/${sessionId}/end`);
      return response.data.data.session;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getAgoraToken(
    sessionId: string,
    role: 'publisher' | 'subscriber',
  ): Promise<LivestreamAgoraToken> {
    try {
      const response = await api.get(`/livestream/sessions/${sessionId}/token`, {
        params: { role },
      });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getChatHistory(sessionId: string, limit = 50): Promise<LivestreamMessage[]> {
    try {
      const response = await api.get(`/livestream/sessions/${sessionId}/messages`, {
        params: { limit },
      });
      return response.data.data.messages ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async placeLiveOrder(payload: LivestreamOrderPayload): Promise<{ orderId: string; success: boolean }> {
    try {
      const response = await api.post('/livestream/orders', payload);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },
};
