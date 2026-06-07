export type OrderStatus = 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export interface DetailedOrderItem {
  id: string;
  product_id: string | null;
  seller_id?: string | null;
  name: string;
  image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price?: number;
}

export interface DetailedOrder {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  subtotal?: number;
  discount_amount?: number;
  coupon_code?: string | null;
  final_amount?: number;
  payment_status?: string;
  created_at: string;
  updated_at: string;
  order_items: DetailedOrderItem[];
}

export interface WishlistProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  original_price: number | null;
  image_url: string | null;
  category: string | null;
  shop_name: string | null;
  in_stock: boolean;
}

export interface WishlistItemDto {
  id: string;
  product_id: string;
  added_at: string;
  product: WishlistProduct;
}

export interface WishlistCollectionDto {
  id: string;
  name: string;
  created_at: string;
  item_count: number;
  product_ids: string[];
  preview_images: string[];
}
