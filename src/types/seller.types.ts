export interface SellerProfile {
  id: string;
  shop_name: string;
  seller_name: string | null;
  category: string;
  city: string | null;
  state: string | null;
  bio: string | null;
  website_url: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  contact: string | null;
  trust_score: number;
  is_verified_local: boolean;
  profile_photo_url: string | null;
  followers_count: number;
  products_count: number;
  sales_count: number;
  avg_rating: number;
  posts_count: number;
  is_owner: boolean;
  is_following: boolean;
}

export interface SellerFollowState {
  following: boolean;
  followers_count: number;
}

export interface SellerProduct {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  images?: string[];
  category: string | null;
  is_active: boolean;
  rating_avg?: number;
  review_count?: number;
  created_at?: string;
}

export interface SellerReview {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  verified_buyer: boolean;
  product_name?: string;
  reviewer_name: string;
  reviewer_avatar: string | null;
}

export interface SellerPost {
  id: string;
  type: string;
  title: string;
  caption: string | null;
  media_url: string | null;
  media_urls: string[];
  hashtags?: string[];
  product_id: string | null;
  likes_count: number;
  views_count: number;
  is_saved?: boolean;
  created_at: string;
}

export interface SellerLive {
  id: string;
  title: string;
  thumbnail: string | null;
  viewers: number;
  is_live: boolean;
  status?: 'scheduled' | 'live' | 'ended';
  channel_name?: string | null;
  started_at?: string;
  ended_at?: string | null;
  pinned_product?: {
    id: string;
    name: string;
    thumbnail: string | null;
    originalPrice: number;
    discountedPrice: number;
    currency: string;
    stock: number;
  } | null;
  created_at: string;
}

export type SellerTabKey = 'Products' | 'Lives' | 'Reviews' | 'Posts';
