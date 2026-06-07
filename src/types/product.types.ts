export interface ProductSeller {
  id: string;
  name: string;
  avatar_url: string | null;
  contact_number?: string | null;
  category?: string | null;
  business_name?: string | null;
  address?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DeliveryEstimate {
  distance_km: number | null;
  earliest_date: string;
  latest_date: string;
  time_window: string;
  label: string;
  charge?: number;
}

export interface Product {
  id: string;
  seller_id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  images: string[];
  category: string | null;
  in_stock: boolean;
  created_at: string;
  company?: string | null;
  brand?: string | null;
  highlights?: Record<string, string | number | null>;
  delivery_days_min?: number;
  delivery_days_max?: number;
  return_policy_days?: number;
  rating_avg?: number;
  review_count?: number;
  likes_count?: number;
  is_wishlisted?: boolean;
  delivery_charge?: number;
  delivery?: DeliveryEstimate;
  seller?: ProductSeller | null;
  try_on_enabled?: boolean;
  matchPercent?: number;
  similarity?: number;
}

export interface TryOnOverlay {
  x?: number | null;
  y?: number | null;
  scale?: number | null;
  rotation?: number | null;
}

export interface TryOnSession {
  id: string;
  user_id: string;
  product_id: string;
  customer_image_url: string;
  product_image_url: string | null;
  preview_image_url: string | null;
  overlay: TryOnOverlay;
  status: 'ready' | 'processing' | 'failed';
  created_at: string;
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  media_urls: string[];
  aspect_ratings: Record<string, number>;
  verified_buyer: boolean;
  created_at: string;
  user_name: string;
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc';
