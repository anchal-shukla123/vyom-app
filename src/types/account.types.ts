import { User } from '@/types/auth.types';

export interface AccountStats {
  orders: number;
  wishlist: number;
  following: number;
  reviews: number;
  addresses: number;
}

export interface AccountOrder {
  id: string;
  status: string;
  totalAmount: number;
  currency: string;
  paymentStatus: string;
  trackingNumber: string | null;
  createdAt: string;
  deliveredAt: string | null;
  itemCount: number;
  previewItems: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string | null;
  }>;
}

export interface AccountAddress {
  id: string;
  label: string;
  recipient: string | null;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
  createdAt: string;
}

export interface CouponHistoryItem {
  id: string;
  code: string;
  title: string | null;
  orderNumber: string | null;
  discountAmount: number;
  createdAt: string;
}

export interface AccountCouponStats {
  couponsUsed: number;
  savingsEarned: number;
  totalDiscountReceived: number;
  history: CouponHistoryItem[];
}

export interface AddressCreatePayload {
  label?: string;
  recipient?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}

export interface SellerOnboarding {
  id: string;
  businessName: string;
  businessType: string;
  category: string | null;
  website: string | null;
  phone: string | null;
  pickupAddress: string | null;
  gstNumber: string | null;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  submittedAt: string | null;
}

export interface PrivacySecurity {
  twoFactorEnabled: boolean;
  dataExportPending: boolean;
  latestExport: {
    id: string;
    status: string;
    requestedAt: string;
    completedAt: string | null;
  } | null;
}

export interface AccountDashboard {
  profile: User;
  stats: AccountStats;
  shopping: {
    orders: AccountOrder[];
    addresses: AccountAddress[];
    wishlistCount: number;
    addressCount: number;
    coupons: AccountCouponStats;
  };
  account: {
    sellerOnboarding: SellerOnboarding | null;
    bankAccount: {
      accountNumber: string;
      ifscCode: string;
      isVerified: boolean;
    } | null;
    vyapariPlus: {
      status: string;
      title: string;
      subtitle: string;
    };
    purchaseHistory: AccountOrder[];
  };
  feedback: {
    privacySecurity: PrivacySecurity;
    policies: Array<{
      title: string;
      version: string;
    }>;
  };
}

export interface ProfileUpdatePayload {
  name: string;
  city?: string | null;
  mobile?: string | null;
  address?: string | null;
  profileImage?: string | null;
  website?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface SellerOnboardingPayload {
  businessName: string;
  businessType?: string;
  category?: string | null;
  website?: string | null;
  phone?: string | null;
  pickupAddress?: string | null;
  gstNumber?: string | null;
}
