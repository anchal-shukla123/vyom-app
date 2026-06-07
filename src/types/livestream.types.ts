export type LivestreamStatus = 'scheduled' | 'live' | 'ended';
export type LivestreamReactionType = 'love' | 'fire' | 'clap';
export type LivestreamMessageType = 'chat' | 'question' | 'system';

export interface LivestreamProduct {
  id: string;
  name: string;
  thumbnail: string | null;
  originalPrice: number;
  discountedPrice: number;
  currency: string;
  stock: number;
  sizes?: string[];
  colors?: string[];
}

export interface LivestreamMessage {
  id: string;
  sessionId: string;
  userId: string | null;
  username: string;
  avatarColor: string;
  text: string;
  isSeller: boolean;
  isPinned: boolean;
  isAnswered?: boolean;
  timestamp: string;
  type: LivestreamMessageType;
}

export interface QAQuestion {
  id: string;
  sessionId: string;
  userId: string | null;
  username: string;
  question: string;
  isAnswered: boolean;
  isPinned: boolean;
  timestamp: string;
}

export interface LivestreamSession {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string | null;
  sellerBrandColor: string;
  title: string;
  channelName: string;
  status: LivestreamStatus;
  viewerCount: number;
  peakViewerCount: number;
  createdAt: string;
  startedAt: string;
  endedAt: string | null;
  thumbnail: string | null;
  pinnedProduct: LivestreamProduct | null;
  qaEnabled: boolean;
  reactions: Record<LivestreamReactionType, number>;
  totalOrders: number;
  totalRevenue: number;
  isLive: boolean;
}

export interface LivestreamAgoraToken {
  token: string;
  channelName: string;
  uid: number;
  appId: string;
  expiresAt: number;
}

export interface LivestreamOrderPayload {
  sessionId: string;
  productId: string;
  quantity: number;
  size?: string;
  color?: string;
  addressId?: string;
}

export interface LivestreamState {
  session: LivestreamSession | null;
  messages: LivestreamMessage[];
  reactions: Record<LivestreamReactionType, number>;
  questions: QAQuestion[];
  isQAMode: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  connectionState: 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
  agoraToken: LivestreamAgoraToken | null;
}
