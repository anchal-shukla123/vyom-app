export type RefundStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'PARTIAL_REFUND'
  | 'CANCELLED';

export type RefundType =
  | 'FULL'
  | 'PARTIAL'
  | 'DAMAGED_PRODUCT'
  | 'WRONG_PRODUCT'
  | 'MISSING_ITEM'
  | 'DUPLICATE_PAYMENT'
  | 'ORDER_CANCELLED'
  | 'SELLER_REJECTED';

export type RefundTimelineEntry = {
  status: RefundStatus | string;
  note?: string | null;
  actor_id?: string | null;
  at: string;
};

export type RefundOrderItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string | null;
};

export type Refund = {
  id: string;
  paymentId: string;
  orderId: string;
  buyerId: string;
  orderNumber?: string | null;
  orderItemId?: string | null;
  razorpayRefundId?: string | null;
  refundReference?: string | null;
  amount: number;
  requestedAmount: number;
  approvedAmount?: number | null;
  reason: string;
  description?: string | null;
  images: string[];
  refundType?: RefundType | string | null;
  adminNote?: string | null;
  rejectionReason?: string | null;
  refundStatus: RefundStatus;
  status: string;
  isPartial: boolean;
  timeline: RefundTimelineEntry[];
  processedBy?: string | null;
  processedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  buyerName?: string | null;
  sellerName?: string | null;
  orderTotal?: number | null;
  paymentMethod?: string | null;
  orderItems?: RefundOrderItem[] | null;
};

export type RefundEligibility = {
  eligible: boolean;
  reason?: string;
  activeRefundId?: string;
  refunds?: Refund[];
};

export type CreateRefundPayload = {
  orderId: string;
  reason: string;
  description?: string;
  refundType?: RefundType | string;
  orderItemIds?: string[];
  images?: Array<{ base64: string; mimeType?: string } | string>;
};

export const REFUND_REASONS = [
  { value: 'DAMAGED_PRODUCT', label: 'Damaged Product' },
  { value: 'WRONG_PRODUCT', label: 'Wrong Product' },
  { value: 'MISSING_ITEM', label: 'Missing Item' },
  { value: 'DEFECTIVE_PRODUCT', label: 'Received Defective Product' },
  { value: 'DUPLICATE_PAYMENT', label: 'Duplicate Payment' },
  { value: 'SELLER_FRAUD', label: 'Seller Fraud' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  REQUESTED: 'Requested',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  PARTIAL_REFUND: 'Partial Refund',
  CANCELLED: 'Cancelled',
};
