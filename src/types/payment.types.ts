import type { AccountAddress } from '@/types/account.types';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod' | 'wallet';

export interface CheckoutItemInput {
  productId: string;
  quantity: number;
  variant?: Record<string, string | number | boolean | null> | null;
}

export interface CheckoutSummaryItem {
  productId: string;
  sellerId: string | null;
  sellerName: string;
  name: string;
  imageUrl: string | null;
  variant: Record<string, string | number | boolean | null> | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface CheckoutDeliveryBreakdown {
  sellerId: string | null;
  sellerName: string;
  distanceKm: number | null;
  charge: number;
}

export interface CheckoutSummary {
  items: CheckoutSummaryItem[];
  subtotal: number;
  platformFee: number;
  platformFeeRate: number;
  deliveryCharge: number;
  deliveryBreakdown: CheckoutDeliveryBreakdown[];
  discount: number;
  total: number;
  couponCode: string | null;
  couponInfo: {
    id?: string;
    code: string;
    discountType: 'fixed' | 'percentage' | 'flat' | 'percent';
    discountValue: number;
  } | null;
  deliveryFree: boolean;
}

export interface PlaceOrderPayload {
  items: CheckoutItemInput[];
  addressId: string;
  couponCode?: string;
  paymentMethod: PaymentMethod;
}

export interface PlaceOrderResponse {
  orderId: string;
  orderNumber: string;
  paymentMode?: PaymentMethod;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  amount: number;
  currency: string;
}

export interface VerifyPaymentPayload {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  method: PaymentMethod;
  vpa?: string | null;
}

export interface SavedPaymentMethod {
  id: string;
  type: 'upi' | 'card' | 'netbanking';
  vpa: string | null;
  cardLast4: string | null;
  cardBrand: string | null;
  bankName: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface OrderDetailItem {
  id: string;
  product_id: string | null;
  seller_id: string | null;
  seller_name: string | null;
  name: string;
  image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  variant: Record<string, string | number | boolean | null> | null;
}

export interface OrderTrackingEvent {
  id: string;
  status: string;
  note: string | null;
  occurred_at: string;
}

export interface OrderDetail {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  platform_fee: number;
  delivery_charge: number;
  discount_amount: number;
  coupon_code: string | null;
  currency: string;
  payment_status: string;
  tracking_number: string | null;
  created_at: string;
  updated_at: string;
  address: AccountAddress | null;
  order_items: OrderDetailItem[];
  payment: {
    id: string;
    method: PaymentMethod;
    vpa: string | null;
    amount: number;
    currency: string;
    status: string;
    razorpay_order_id: string | null;
    razorpay_payment_id: string | null;
    captured_at: string | null;
    created_at: string;
  } | null;
  tracking: OrderTrackingEvent[];
}
