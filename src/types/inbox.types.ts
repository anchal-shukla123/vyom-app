export type MessageStatus = 'sent' | 'delivered' | 'read';
export type OnlineStatus = 'online' | 'away' | 'offline';
export type AlertType =
  | 'squad_deal'
  | 'order_delivered'
  | 'price_drop'
  | 'live_nearby'
  | 'order_shipped'
  | 'order_confirmed';
export type OrderStatus =
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';
export type ReactionEmoji = string;

export interface Reaction {
  emoji: ReactionEmoji | string;
  count: number;
  reactedByMe: boolean;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string | null;
  senderName: string;
  content: string;
  timestamp: string;
  status: MessageStatus;
  reactions: Reaction[];
  imageUrl?: string | null;
  isSystem?: boolean;
  pending?: boolean;
}

export interface Conversation {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatarColor: string;
  sellerAvatarInitial: string;
  sellerAvatarUrl?: string | null;
  onlineStatus: OnlineStatus;
  lastMessage: string;
  lastMessageTime: string;
  lastMessageStatus: MessageStatus;
  unreadCount: number;
  isTyping: boolean;
  lastSenderId: string | null;
  pinned?: boolean;
  muted?: boolean;
}

export interface OrderUpdate {
  id: string;
  orderId: string;
  orderNumber: string;
  sellerId: string;
  sellerName: string;
  sellerAvatarColor: string;
  sellerAvatarInitial: string;
  productName: string;
  productImageUrl?: string | null;
  status: OrderStatus;
  statusLabel: string;
  statusDetail: string;
  estimatedDelivery?: string | null;
  timestamp: string;
  unread: boolean;
  amount: number;
  trackingId?: string | null;
  routeTo?: string;
  routeParams?: Record<string, string | undefined>;
}

export interface Alert {
  id: string;
  type: AlertType;
  title: string;
  subtitle: string;
  body: string;
  timestamp: string;
  read: boolean;
  routeTo: string;
  routeParams?: Record<string, unknown>;
  expiresAt?: string | null;
  metadata?: {
    savings?: number;
    discount?: number;
    spotsLeft?: number;
    sellerName?: string;
    productName?: string;
    liveSessionId?: string;
  };
}

export interface InboxSummary {
  conversations: Conversation[];
  orderUpdates: OrderUpdate[];
  alerts: Alert[];
}
