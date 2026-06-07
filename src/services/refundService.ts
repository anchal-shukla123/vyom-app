import api from '@/services/api/axiosInstance';
import type { CreateRefundPayload, Refund, RefundEligibility } from '@/types/refund';

const getMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback;

export const refundService = {
  async requestRefund(payload: CreateRefundPayload): Promise<Refund> {
    try {
      const response = await api.post('/refunds/request', payload);
      return response.data.data.refund;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to submit refund request.'));
    }
  },

  async getMyRefunds(params?: { status?: string; limit?: number; offset?: number }) {
    try {
      const response = await api.get('/refunds/my', { params });
      return {
        refunds: response.data.data.refunds as Refund[],
        total: response.data.meta?.total ?? 0,
      };
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load refunds.'));
    }
  },

  async getRefund(refundId: string): Promise<Refund> {
    try {
      const response = await api.get(`/refunds/${refundId}`);
      return response.data.data.refund;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load refund.'));
    }
  },

  async getOrderEligibility(orderId: string): Promise<RefundEligibility> {
    try {
      const response = await api.get(`/refunds/order/${orderId}/eligibility`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to check refund eligibility.'));
    }
  },

  async cancelRefund(refundId: string): Promise<Refund> {
    try {
      const response = await api.patch('/refunds/cancel', { refundId });
      return response.data.data.refund;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to cancel refund.'));
    }
  },
};
