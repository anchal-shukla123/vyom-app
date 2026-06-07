import api from '@/services/api/axiosInstance';
import {
  AccountDashboard,
  AddressCreatePayload,
  ProfileUpdatePayload,
  SellerOnboardingPayload,
} from '@/types/account.types';

export const accountService = {
  getDashboard: (): Promise<{ dashboard: AccountDashboard }> =>
    api.get('/account/dashboard').then((r) => ({ dashboard: r.data.data })),

  updateProfile: (payload: ProfileUpdatePayload) =>
    api.patch('/account/profile', payload).then((r) => r.data),

  getOrders: () =>
    api.get('/account/orders').then((r) => r.data.data),

  getAddresses: () =>
    api.get('/account/addresses').then((r) => r.data.data),

  saveAddress: (payload: AddressCreatePayload) =>
    api.post('/account/addresses', payload).then((r) => r.data.data),

  submitSellerOnboarding: (payload: SellerOnboardingPayload) =>
    api.post('/account/seller-onboarding', payload).then((r) => r.data),

  updateSecurity: (payload: { twoFactorEnabled: boolean }) =>
    api.patch('/account/security', payload).then((r) => r.data),

  registerPushToken: (payload: { token: string; platform: 'android' | 'ios' }) =>
    api.post('/account/push-token', payload).then((r) => r.data),

  requestDataExport: () =>
    api.post('/account/data-export').then((r) => r.data),
};
