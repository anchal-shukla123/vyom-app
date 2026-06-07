import { create } from 'zustand';
import { AuthState, RegisterPayload, User } from '@/types/auth.types';
import { STORAGE_KEYS } from '@/constants';
import { appStorage } from '@/lib/storage';
import { queryClient } from '@/lib/queryClient';
import authService from '@/services/api/authService';
import { clearApiAuthState, registerAuthSyncHandlers, setApiAuthTokens } from '@/services/api/axiosInstance';

let isLoggingOut = false;

interface AuthActions {
  hydrate:            () => Promise<void>;
  loginAction:        (email: string, password: string) => Promise<void>;
  googleLoginAction:  (idToken: string, role?: 'buyer' | 'seller') => Promise<void>;
  registerAction:     (payload: RegisterPayload) => Promise<{ userId: string; email: string; message?: string }>;
  verifyEmailAction:  (userId: string, code: string) => Promise<void>;
  logoutAction:       () => Promise<void>;
  refreshUser:        () => Promise<void>;
  setTokens:          (accessToken: string, refreshToken: string) => Promise<void>;
  setUser:            (user: User) => void;
  clearAuth:          () => Promise<void>;
}

const initialState: AuthState = {
  user:         null,
  accessToken:  null,
  refreshToken: null,
  isLoading:    false,
  isHydrated:   false,
};

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  ...initialState,

  hydrate: async () => {
    try {
      const [accessToken, refreshToken, userJson] = await Promise.all([
        appStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
        appStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
        appStorage.getItem(STORAGE_KEYS.USER),
      ]);
      const user = userJson ? (JSON.parse(userJson) as User) : null;
      setApiAuthTokens(accessToken || null, refreshToken || null);
      set({ accessToken: accessToken || null, refreshToken: refreshToken || null, user, isHydrated: true });
    } catch {
      clearApiAuthState();
      set({ isHydrated: true });
    }
  },

  setTokens: async (accessToken, refreshToken) => {
    await Promise.all([
      appStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken),
      appStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken),
    ]);
    setApiAuthTokens(accessToken, refreshToken);
    set({ accessToken, refreshToken });
  },

  setUser: (user) => {
    if (!get().accessToken) return;
    appStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    set({ user });
  },

  // ── Login ──────────────────────────────────────────────────────────────────
  loginAction: async (email, password) => {
    set({ isLoading: true });
    try {
      const res = await authService.login({ email, password });
      const { user, accessToken, refreshToken } = res.data;
      await get().setTokens(accessToken, refreshToken);
      get().setUser(user);
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Google Login ───────────────────────────────────────────────────────────
  googleLoginAction: async (idToken, role = 'buyer') => {
    set({ isLoading: true });
    try {
      const res = await authService.googleLogin({ idToken, role });
      const { user, accessToken, refreshToken } = res.data;
      await get().setTokens(accessToken, refreshToken);
      get().setUser(user);
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Register — returns userId for email verification step ─────────────────
  registerAction: async (payload) => {
    set({ isLoading: true });
    try {
      const res = await authService.register({
        ...payload,
        email: payload.email.trim().toLowerCase(),
        mobile: payload.mobile?.trim() || null,
      });
      const userId = res.data?.user?.id;
      if (!userId) {
        throw new Error('Registration succeeded but no verification user ID was returned.');
      }
      return {
        userId,
        email: res.data?.user?.email ?? payload.email.trim().toLowerCase(),
        message: typeof res.message === 'string' ? res.message : undefined,
      };
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Verify email — logs user in ───────────────────────────────────────────
  verifyEmailAction: async (userId, code) => {
    set({ isLoading: true });
    try {
      const res = await authService.verifyEmail({ userId, code });
      const { user, accessToken, refreshToken } = res.data;
      await get().setTokens(accessToken, refreshToken);
      get().setUser(user);
    } finally {
      set({ isLoading: false });
    }
  },

  refreshUser: async () => {
    if (!get().accessToken) return;
    try {
      const res = await authService.getMe();
      if (!get().accessToken) return;
      get().setUser(res.data.user);
    } catch { /* silent */ }
  },

  logoutAction: async () => {
    if (isLoggingOut) return;
    isLoggingOut = true;
    set({ isLoading: true });

    try {
      const storedRefreshToken = await appStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const refreshToken = storedRefreshToken || get().refreshToken;

      // Clear local session first so navigation and UI update immediately.
      await get().clearAuth();
      queryClient.clear();

      if (refreshToken) {
        void authService.logout(refreshToken).catch(() => {});
      }
    } finally {
      isLoggingOut = false;
      set({ isLoading: false });
    }
  },

  clearAuth: async () => {
    await Promise.all([
      appStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
      appStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      appStorage.removeItem(STORAGE_KEYS.USER),
    ]);
    clearApiAuthState();
    set({ user: null, accessToken: null, refreshToken: null, isLoading: false });
  },
}));

registerAuthSyncHandlers({
  onTokensRefreshed: (accessToken, refreshToken) => {
    if (isLoggingOut) return;
    useAuthStore.setState({ accessToken, refreshToken });
  },
  onSessionExpired: () => {
    void useAuthStore.getState().clearAuth();
    queryClient.clear();
  },
});

export const useUser       = () => useAuthStore((s) => s.user);
export const useIsLoggedIn = () => useAuthStore((s) => !!s.accessToken && !!s.user);
export const useIsLoading  = () => useAuthStore((s) => s.isLoading);
export const useIsHydrated = () => useAuthStore((s) => s.isHydrated);
