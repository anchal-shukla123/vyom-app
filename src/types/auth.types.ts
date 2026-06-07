// ── User ──────────────────────────────────────────────────────────────────────
export interface User {
  id:              string;
  name:            string;
  email:           string | null;
  mobile:          string | null;
  role:            'buyer' | 'seller' | 'admin';
  isEmailVerified: boolean;
  profileImage:    string | null;
  city:            string | null;
  address?:        string | null;
  latitude?:       number | null;
  longitude?:      number | null;
  createdAt:       string;
}

// ── Auth State ────────────────────────────────────────────────────────────────
export interface AuthState {
  user:         User | null;
  accessToken:  string | null;
  refreshToken: string | null;
  isLoading:    boolean;
  isHydrated:   boolean;
}

// ── API Payloads ──────────────────────────────────────────────────────────────
export interface RegisterPayload {
  name:     string;
  email:    string;
  password: string;
  role?:    'buyer' | 'seller';
  mobile?:  string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  seller?: {
    businessName: string;
    businessType: 'individual' | 'company';
    category: string;
    website?: string | null;
    pickupAddress?: string | null;
    panCard: string;
    aadhaar?: string | null;
    incorporationCertificate?: string | null;
    bankAccount: {
      accountNumber: string;
      ifscCode: string;
    };
  };
}

export interface LoginPayload {
  email:    string;
  password: string;
}

export interface GoogleLoginPayload {
  idToken: string;
  role?:   'buyer' | 'seller';
}

export interface VerifyEmailPayload {
  userId: string;
  code:   string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  userId:          string;
  token:           string;
  newPassword:     string;
  confirmPassword: string;
}

// ── API Responses ─────────────────────────────────────────────────────────────
export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user:                  User;
    accessToken:           string;
    refreshToken:          string;
    verificationRequired?: boolean;
    userId?:               string;
  };
}

export interface ApiError {
  success: false;
  message: string;
  data?:   { verificationRequired?: boolean; userId?: string };
  errors?: Array<{ field: string; message: string }>;
}
