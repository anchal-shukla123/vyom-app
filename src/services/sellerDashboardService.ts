import { API_BASE_URL } from '@/constants';
import api from '@/services/api/axiosInstance';
import { registerForPushNotificationsAsync } from '@/services/pushNotificationService';
import {
  NotificationType,
  OrderStatus,
  ProductUpsertPayload,
  SellerDashboardPayload,
  SellerNotification,
  SellerProduct,
} from '@/types/sellerDashboard.types';

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
};

type NotificationHandler = (notification: SellerNotification) => void;

const uniqueId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const getSocketOrigin = () => {
  try {
    const parsed = new URL(API_BASE_URL);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');
  }
};

const createNotification = (type: NotificationType, title: string, message: string, entityId?: string): SellerNotification => ({
  id: uniqueId('nt'),
  type,
  title,
  message,
  entityId,
  read: false,
  createdAt: new Date().toISOString(),
});

export const sellerDashboardService = {
  async getDashboard(): Promise<SellerDashboardPayload> {
    const { data } = await api.get<ApiEnvelope<{ dashboard: SellerDashboardPayload }>>('/sellers/dashboard', {
      cache: { ttl: 20_000, key: 'seller-dashboard' },
    });
    return data.data.dashboard;
  },

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    await api.patch(`/sellers/orders/${orderId}/status`, { status });
    return createNotification('new_order', 'Order status updated', `${orderId} moved to ${status}.`, orderId);
  },

  async downloadInvoice(orderId: string) {
    const { data } = await api.get<ApiEnvelope<{ url: string }>>(`/sellers/orders/${orderId}/invoice`);
    return data.data.url;
  },

  async upsertProduct(payload: ProductUpsertPayload): Promise<SellerProduct> {
    const endpoint = payload.id ? `/sellers/products/${payload.id}` : '/sellers/products';
    const method = payload.id ? api.patch : api.post;
    const { data } = await method<ApiEnvelope<{ product: SellerProduct }>>(endpoint, payload);
    return data.data.product;
  },

  async deleteProduct(productId: string) {
    await api.delete(`/sellers/products/${productId}`);
  },

  async requestWithdrawal(amount: number) {
    await api.post('/sellers/wallet/withdrawals', { amount });
    return createNotification('refund_completed', 'Withdrawal requested', `₹${amount.toLocaleString('en-IN')} withdrawal is queued.`);
  },

  async replyToReview(reviewId: string, reply: string) {
    await api.post(`/sellers/reviews/${reviewId}/reply`, { reply });
  },

  async reportReview(reviewId: string) {
    await api.post(`/sellers/reviews/${reviewId}/report`);
  },

  async registerPushToken() {
    const token = await registerForPushNotificationsAsync();
    if (!token) return null;
    await api.post('/sellers/notifications/push-token', { token });
    return token;
  },

  subscribeToRealtimeNotifications(sellerId: string, onNotification: NotificationHandler) {
    let socket: { off: (event: string) => void; disconnect: () => void } | null = null;
    let cancelled = false;

    void import('socket.io-client')
      .then(({ io }) => {
        if (cancelled) return;
        const client = io(getSocketOrigin(), {
          transports: ['websocket'],
          path: '/socket.io',
          query: { sellerId },
        });
        client.on('seller:notification', (payload: SellerNotification) => onNotification(payload));
        socket = client;
      })
      .catch(() => null);

    return () => {
      cancelled = true;
      socket?.off('seller:notification');
      socket?.disconnect();
    };
  },
};
