export type SquadDealStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'SUCCESSFUL'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED';

export type SquadDealPaymentStatus = 'PENDING' | 'AUTHORIZED' | 'PAID' | 'REFUNDED';

export type SquadDealState =
  | 'EARLY'
  | 'HALF_FULL'
  | 'ALMOST_FULL'
  | 'LAST_SPOT'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'SUCCESSFUL';

export interface SquadDealMember {
  id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  joined_at: string;
  payment_status: SquadDealPaymentStatus;
}

export interface SquadDealSeller {
  id: string;
  name: string;
  avatar_url: string | null;
  city?: string | null;
  business_name?: string | null;
}

export interface SquadDealProduct {
  id: string;
  name: string;
  price: number;
  stock: number;
  images: string[];
  category?: string | null;
}

export interface SquadDeal {
  id: string;
  seller_id: string;
  product_id: string;
  title: string;
  description: string | null;
  category: string | null;
  original_price: number;
  deal_price: number;
  discount_percent: number;
  target_participants: number;
  current_participants: number;
  min_participants: number;
  start_at: string;
  expires_at: string;
  status: SquadDealStatus;
  state: SquadDealState;
  cover_image: string | null;
  location_lat: number | null;
  location_lng: number | null;
  radius_km: number;
  created_at: string;
  updated_at: string;
  savings_amount: number;
  progress_percent: number;
  seconds_remaining: number;
  distance_km: number | null;
  is_joined: boolean;
  member_payment_status: SquadDealPaymentStatus | null;
  seller: SquadDealSeller;
  product: SquadDealProduct;
  members: SquadDealMember[];
  share_count: number;
  view_count: number;
  join_count: number;
}

export interface CreateSquadDealPayload {
  productId: string;
  title: string;
  description?: string;
  category?: string;
  originalPrice?: number;
  dealPrice: number;
  targetParticipants: number;
  minParticipants?: number;
  startAt?: string;
  expiresAt: string;
  coverImage?: string;
  locationLat?: number | null;
  locationLng?: number | null;
  radiusKm?: number;
}

export interface SquadDealFilters {
  category?: string;
  search?: string;
  latitude?: number | null;
  longitude?: number | null;
  radiusKm?: number;
  mode?: 'all' | 'nearby' | 'trending' | 'endingSoon' | 'joined';
}

export interface SquadDealPaymentSession {
  member: {
    id: string;
    squad_deal_id: string;
    user_id: string;
    payment_status: SquadDealPaymentStatus;
    amount: string | number;
    currency: string;
    razorpay_order_id: string;
  };
  payment: {
    razorpayOrderId: string;
    razorpayKeyId: string;
    amount: number;
    currency: string;
  };
}

export interface SellerSquadDealAnalytics {
  total_deals: number;
  active_deals: number;
  successful_deals: number;
  participants: number;
  revenue: number;
  events: Record<string, number>;
}
