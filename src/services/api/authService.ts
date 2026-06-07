import api from './axiosInstance';
import {
  RegisterPayload, LoginPayload, GoogleLoginPayload,
  VerifyEmailPayload, ForgotPasswordPayload, ResetPasswordPayload,
} from '@/types/auth.types';

const authService = {
  register: (payload: RegisterPayload) =>
    api.post('/auth/register', payload).then(r => r.data),

  login: (payload: LoginPayload) =>
    api.post('/auth/login', payload).then(r => r.data),

  googleLogin: (payload: GoogleLoginPayload) =>
    api.post('/auth/google', payload).then(r => r.data),

  verifyEmail: (payload: VerifyEmailPayload) =>
    api.post('/auth/verify-email', payload).then(r => r.data),

  resendVerification: (userId: string) =>
    api.post('/auth/resend-verification', { userId }).then(r => r.data),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    api.post('/auth/forgot-password', payload).then(r => r.data),

  resetPassword: (payload: ResetPasswordPayload) =>
    api.post('/auth/reset-password', payload).then(r => r.data),

  refreshTokens: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }).then(r => r.data),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then(r => r.data),

  getMe: () =>
    api.get('/auth/me').then(r => r.data),

  updateLocation: (payload: {
    latitude: number;
    longitude: number;
    address?: string | null;
    city?: string | null;
  }) =>
    api.patch('/auth/location', payload).then(r => r.data),
};

export default authService;
