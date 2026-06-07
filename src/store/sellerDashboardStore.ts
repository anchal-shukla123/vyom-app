import { create } from 'zustand';
import { sellerDashboardService } from '@/services/sellerDashboardService';
import {
  OrderStatus,
  ProductUpsertPayload,
  SellerActivity,
  SellerDashboardPayload,
  SellerNotification,
  SellerProduct,
  SellerReview,
  SellerThemeMode,
} from '@/types/sellerDashboard.types';

interface SellerDashboardState {
  dashboard: SellerDashboardPayload | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  activeTheme: SellerThemeMode;
  notificationUnsubscribe: (() => void) | null;
  loadDashboard: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  upsertProduct: (payload: ProductUpsertPayload) => Promise<SellerProduct>;
  deleteProduct: (productId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notification: SellerNotification) => void;
  startRealtime: () => void;
  stopRealtime: () => void;
  requestWithdrawal: (amount: number) => Promise<void>;
  replyToReview: (reviewId: string, reply: string) => Promise<void>;
  reportReview: (reviewId: string) => Promise<void>;
  setThemeMode: (theme: SellerThemeMode) => void;
}

const updateDashboard = (
  dashboard: SellerDashboardPayload | null,
  updater: (dashboard: SellerDashboardPayload) => SellerDashboardPayload
) => dashboard ? updater(dashboard) : dashboard;

export const useSellerDashboardStore = create<SellerDashboardState>((set, get) => ({
  dashboard: null,
  isLoading: false,
  isRefreshing: false,
  error: null,
  activeTheme: 'system',
  notificationUnsubscribe: null,

  loadDashboard: async () => {
    set({ isLoading: true, error: null });
    try {
      const dashboard = await sellerDashboardService.getDashboard();
      set({ dashboard, activeTheme: dashboard.settings.theme, isLoading: false });
      get().startRealtime();
      void sellerDashboardService.registerPushToken();
    } catch (error: any) {
      set({ error: error?.message ?? 'Unable to load seller dashboard.', isLoading: false });
    }
  },

  refreshDashboard: async () => {
    set({ isRefreshing: true, error: null });
    try {
      const dashboard = await sellerDashboardService.getDashboard();
      set({ dashboard, activeTheme: dashboard.settings.theme, isRefreshing: false });
    } catch (error: any) {
      set({ error: error?.message ?? 'Unable to refresh seller dashboard.', isRefreshing: false });
    }
  },

  updateOrderStatus: async (orderId, status) => {
    const notification = await sellerDashboardService.updateOrderStatus(orderId, status);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        orders: dashboard.orders.map((order) =>
          order.id === orderId ? { ...order, status } : order
        ),
      })),
    }));
    get().addNotification(notification);
  },

  upsertProduct: async (payload) => {
    const product = await sellerDashboardService.upsertProduct(payload);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => {
        const exists = dashboard.products.some((item) => item.id === product.id);
        return {
          ...dashboard,
          products: exists
            ? dashboard.products.map((item) => item.id === product.id ? product : item)
            : [product, ...dashboard.products],
        };
      }),
    }));
    return product;
  },

  deleteProduct: async (productId) => {
    await sellerDashboardService.deleteProduct(productId);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        products: dashboard.products.filter((product) => product.id !== productId),
      })),
    }));
  },

  markNotificationRead: (notificationId) => {
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        notifications: dashboard.notifications.map((notification) =>
          notification.id === notificationId ? { ...notification, read: true } : notification
        ),
      })),
    }));
  },

  markAllNotificationsRead: () => {
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        notifications: dashboard.notifications.map((notification) => ({ ...notification, read: true })),
      })),
    }));
  },

  addNotification: (notification) => {
    const activityType: SellerActivity['type'] = notification.type.includes('refund')
      ? 'refund'
      : notification.type === 'new_review'
        ? 'review'
        : notification.type === 'out_of_stock'
          ? 'product'
          : 'order';

    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        notifications: [notification, ...dashboard.notifications].slice(0, 80),
        recentActivity: [
          {
            id: `activity_${notification.id}`,
            type: activityType,
            title: notification.title,
            description: notification.message,
            createdAt: notification.createdAt,
          },
          ...dashboard.recentActivity,
        ].slice(0, 20),
      })),
    }));
  },

  startRealtime: () => {
    const { dashboard, notificationUnsubscribe } = get();
    if (!dashboard || notificationUnsubscribe) return;
    const unsubscribe = sellerDashboardService.subscribeToRealtimeNotifications(
      dashboard.session.sellerId,
      get().addNotification
    );
    set({ notificationUnsubscribe: unsubscribe });
  },

  stopRealtime: () => {
    get().notificationUnsubscribe?.();
    set({ notificationUnsubscribe: null });
  },

  requestWithdrawal: async (amount) => {
    const notification = await sellerDashboardService.requestWithdrawal(amount);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        wallet: {
          ...dashboard.wallet,
          balance: Math.max(0, dashboard.wallet.balance - amount),
          pendingSettlements: dashboard.wallet.pendingSettlements + amount,
          transactions: [
            {
              id: `txn_${Date.now()}`,
              title: 'Withdrawal requested',
              amount,
              status: 'pending',
              type: 'debit',
              createdAt: new Date().toISOString(),
            },
            ...dashboard.wallet.transactions,
          ],
        },
      })),
    }));
    get().addNotification(notification);
  },

  replyToReview: async (reviewId, reply) => {
    await sellerDashboardService.replyToReview(reviewId, reply);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        reviews: dashboard.reviews.map((review): SellerReview =>
          review.id === reviewId ? { ...review, replied: true, reply } : review
        ),
      })),
    }));
  },

  reportReview: async (reviewId) => {
    await sellerDashboardService.reportReview(reviewId);
    set((state) => ({
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        reviews: dashboard.reviews.map((review): SellerReview =>
          review.id === reviewId ? { ...review, reported: true } : review
        ),
      })),
    }));
  },

  setThemeMode: (theme) => {
    set((state) => ({
      activeTheme: theme,
      dashboard: updateDashboard(state.dashboard, (dashboard) => ({
        ...dashboard,
        settings: { ...dashboard.settings, theme },
      })),
    }));
  },
}));

export const useSellerNotificationCount = () =>
  useSellerDashboardStore((state) =>
    state.dashboard?.notifications.filter((notification) => !notification.read).length ?? 0
  );
