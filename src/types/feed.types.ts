export interface Seller {
  id: string;
  name: string;
  avatar_url: string | null;
  distance_km?: number | null;
  is_followed?: boolean;
}

export interface FeedProduct {
  id: string;
  name: string;
  price: number;
  price_max?: number;
  images?: string[];
  category?: string | null;
  in_stock?: boolean;
  rating_avg?: number;
  likes_count?: number;
}

export interface FeedPost {
  id: string;
  user_id: string;
  type: 'post' | 'reel' | 'story';
  caption: string | null;
  media_urls: string[];
  hashtags: string[];
  product_id: string | null;
  allow_comments: boolean;
  share_to_feed: boolean;
  squad_deal: boolean;
  expires_at: string | null;
  created_at: string;
  saved_at?: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  is_liked?: boolean;
  is_saved?: boolean;
  seller: Seller;
  product?: FeedProduct | null;
}
