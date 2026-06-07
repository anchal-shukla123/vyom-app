import api from '@/services/api/axiosInstance';
import type {
  CheckoutItemInput,
  CheckoutSummary,
  OrderDetail,
  PlaceOrderPayload,
  PlaceOrderResponse,
  SavedPaymentMethod,
  VerifyPaymentPayload,
} from '@/types/payment.types';

const getMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback;

export const paymentService = {
  async getCheckoutSummary(
    items: CheckoutItemInput[],
    couponCode?: string,
    addressId?: string
  ): Promise<CheckoutSummary> {
    try {
      const response = await api.post('/orders/checkout-summary', { items, couponCode, addressId });
      return response.data.data.summary;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to calculate checkout total.'));
    }
  },

  async placeOrder(payload: PlaceOrderPayload): Promise<PlaceOrderResponse> {
    try {
      const response = await api.post('/orders', payload);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to place order.'));
    }
  },

  async verifyPayment(payload: VerifyPaymentPayload): Promise<{ order: OrderDetail }> {
    try {
      const response = await api.post('/orders/verify-payment', payload);
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Payment verification failed.'));
    }
  },

  async getOrder(orderId: string): Promise<OrderDetail> {
    try {
      const response = await api.get(`/orders/${orderId}`);
      return response.data.data.order;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load order.'));
    }
  },

  async cancelOrder(orderId: string, reason?: string) {
    try {
      await api.post(`/orders/${orderId}/cancel`, { reason });
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to cancel order.'));
    }
  },

  async getSavedMethods(): Promise<SavedPaymentMethod[]> {
    try {
      const response = await api.get('/payment-methods');
      return response.data.data.methods ?? [];
    } catch {
      return [];
    }
  },

  async validateCoupon(couponCode: string, subtotal: number) {
    try {
      const response = await api.post('/coupons/validate', { couponCode, subtotal });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getMessage(error, 'Invalid coupon.'));
    }
  },
};
