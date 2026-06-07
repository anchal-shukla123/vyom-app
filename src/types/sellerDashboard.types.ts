export type SellerThemeMode = 'light' | 'dark' | 'system';

export type SellerPermission =
  | 'dashboard.read'
  | 'orders.manage'
  | 'products.manage'
  | 'refunds.manage'
  | 'wallet.manage'
  | 'settings.manage'
  | 'support.reply';

export type SellerRole = 'owner' | 'manager' | 'support' | 'viewer';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type RefundStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export type NotificationType =
  | 'new_order'
  | 'order_cancelled'
  | 'refund_requested'
  | 'refund_completed'
  | 'out_of_stock'
  | 'new_review';

export interface SellerSession {
  sellerId: string;
  storeName: string;
  ownerName: string;
  avatarUrl?: string | null;
  isVerified: boolean;
  role: SellerRole;
  permissions: SellerPermission[];
  locale: 'en-IN' | 'hi-IN' | 'ta-IN';
  currency: 'INR';
}

export interface SellerMetric {
  id: string;
  label: string;
  value: string;
  helper: string;
  trend: number;
  tone: 'rose' | 'blue' | 'green' | 'amber' | 'purple' | 'slate';
}

export interface ChartPoint {
  label: string;
  sales: number;
  orders: number;
  refunds?: number;
  cancellations?: number;
  customers?: number;
  conversion?: number;
}

export interface TopProduct {
  id: string;
  name: string;
  category: string;
  imageUrl?: string | null;
  price: number;
  unitsSold: number;
  revenue: number;
  stock: number;
  views: number;
  conversionRate: number;
  rating: number;
}

export interface SellerActivity {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  type: 'order' | 'refund' | 'product' | 'review' | 'wallet';
}

export interface SellerOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  placedAt: string;
  deliveryEta: string;
  paymentMode: 'prepaid' | 'cod';
  address: string;
  items: Array<{ productId: string; name: string; quantity: number; price: number }>;
  tracking: Array<{ label: string; completed: boolean; at?: string }>;
}

export interface SellerProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  mrp: number;
  stock: number;
  lowStockThreshold: number;
  status: 'active' | 'draft' | 'paused';
  views: number;
  conversionRate: number;
  rating: number;
  imageUrl?: string | null;
}

export interface SellerRefund {
  id: string;
  orderId: string;
  customerName: string;
  amount: number;
  status: RefundStatus;
  reason: string;
  requestedAt: string;
  tracker: Array<{ label: string; completed: boolean }>;
}

export interface SellerReview {
  id: string;
  customerName: string;
  productName: string;
  rating: number;
  text: string;
  createdAt: string;
  replied: boolean;
  reply?: string;
  reported?: boolean;
}

export interface WalletTransaction {
  id: string;
  title: string;
  amount: number;
  status: 'settled' | 'pending' | 'failed';
  createdAt: string;
  type: 'credit' | 'debit';
}

export interface SellerNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  routeTo?: string;
  entityId?: string;
}

export interface SellerCoupon {
  id: string;
  code: string;
  discount: string;
  redemptions: number;
  status: 'active' | 'scheduled' | 'expired';
}

export interface SellerBanner {
  id: string;
  title: string;
  placement: 'storefront' | 'category' | 'checkout';
  status: 'live' | 'draft';
  impressions: number;
}

export interface BuyerChatThread {
  id: string;
  buyerName: string;
  lastMessage: string;
  unread: number;
  updatedAt: string;
}

export interface SellerDashboardPayload {
  session: SellerSession;
  metrics: SellerMetric[];
  weeklyAnalytics: ChartPoint[];
  monthlyAnalytics: ChartPoint[];
  yearlyAnalytics: ChartPoint[];
  topProducts: TopProduct[];
  recentActivity: SellerActivity[];
  orders: SellerOrder[];
  products: SellerProduct[];
  refunds: SellerRefund[];
  reviews: SellerReview[];
  notifications: SellerNotification[];
  wallet: {
    balance: number;
    earningsThisMonth: number;
    pendingSettlements: number;
    nextSettlementAt: string;
    transactions: WalletTransaction[];
  };
  settings: {
    storeName: string;
    language: SellerSession['locale'];
    theme: SellerThemeMode;
    pushNotifications: boolean;
    lowStockAlerts: boolean;
    bankAccountMasked: string;
    gstNumber: string;
  };
  coupons: SellerCoupon[];
  banners: SellerBanner[];
  chatThreads: BuyerChatThread[];
}

export interface ProductUpsertPayload {
  id?: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  mrp: number;
  stock: number;
  lowStockThreshold: number;
  imageUri?: string;
}
