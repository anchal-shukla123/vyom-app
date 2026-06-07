import axios, {
  AxiosError,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from '@/constants';
import { appStorage } from '@/lib/storage';

type ApiCacheConfig =
  | boolean
  | number
  | {
      ttl?: number;
      key?: string;
    };

declare module 'axios' {
  export interface AxiosRequestConfig {
    cache?: ApiCacheConfig;
  }
}

const DEFAULT_GET_CACHE_TTL_MS = 45_000;
const MAX_CACHE_ENTRIES = 80;

const TTL_BY_PATH: Array<{ pattern: RegExp; ttl: number }> = [
  { pattern: /^\/products\/categories$/, ttl: 10 * 60_000 },
  { pattern: /^\/products\/featured$/, ttl: 2 * 60_000 },
  { pattern: /^\/products\/for-you$/, ttl: 60_000 },
  { pattern: /^\/products(\/[^/]+)?$/, ttl: 60_000 },
  { pattern: /^\/sellers\//, ttl: 60_000 },
  { pattern: /^\/feed\//, ttl: 30_000 },
  { pattern: /^\/posts\/saved$/, ttl: 30_000 },
  { pattern: /^\/stories\/feed$/, ttl: 20_000 },
  { pattern: /^\/account\/dashboard$/, ttl: 30_000 },
  { pattern: /^\/account\/cart(\/count)?$/, ttl: 20_000 },
  { pattern: /^\/account\/wishlist/, ttl: 30_000 },
  { pattern: /^\/account\/orders/, ttl: 30_000 },
  { pattern: /^\/refunds/, ttl: 15_000 },
  { pattern: /^\/account\/addresses$/, ttl: 2 * 60_000 },
  { pattern: /^\/sellers\/dashboard$/, ttl: 20_000 },
  { pattern: /^\/sellers\/(orders|products|refunds|analytics|wallet|notifications)/, ttl: 20_000 },
  { pattern: /^\/payment-methods$/, ttl: 2 * 60_000 },
  { pattern: /^\/livestream\/sessions$/, ttl: 15_000 },
];

const NO_CACHE_PATHS = [
  /^\/auth\//,
  /^\/inbox(\/|$)/,
  /^\/refunds(\/|$)/,
  /^\/livestream\/sessions\/[^/]+\/token$/,
  /^\/livestream\/sessions\/[^/]+\/messages$/,
];

type CacheEntry = {
  expiresAt: number;
  response: AxiosResponse;
};

const responseCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<AxiosResponse>>();
let memoryAccessToken: string | null | undefined;
let memoryRefreshToken: string | null | undefined;

const stableStringify = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;

  return Object.keys(value as Record<string, unknown>)
    .sort()
    .map((key) => `${key}:${stableStringify((value as Record<string, unknown>)[key])}`)
    .join('|');
};

const normalizePath = (url: string) => {
  try {
    const parsed = new URL(url, API_BASE_URL);
    const basePath = new URL(API_BASE_URL).pathname.replace(/\/$/, '');
    return parsed.pathname.startsWith(basePath)
      ? parsed.pathname.slice(basePath.length) || '/'
      : parsed.pathname;
  } catch {
    return url.split('?')[0];
  }
};

const tokenScope = (token: string | null) =>
  token ? `${token.length}:${token.slice(-16)}` : 'public';

const getStoredAccessToken = async () => {
  if (memoryAccessToken !== undefined) return memoryAccessToken;
  memoryAccessToken = (await appStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)) || null;
  return memoryAccessToken;
};

const getStoredRefreshToken = async () => {
  if (memoryRefreshToken !== undefined) return memoryRefreshToken;
  memoryRefreshToken = (await appStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)) || null;
  return memoryRefreshToken;
};

export const clearApiCache = () => {
  responseCache.clear();
  inFlightGets.clear();
};

export const setApiAuthTokens = (accessToken: string | null, refreshToken: string | null) => {
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;
  clearApiCache();
};

export const clearApiAuthState = () => {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  clearApiCache();
};

const getCacheTtl = (path: string, config?: AxiosRequestConfig) => {
  if (typeof config?.cache === 'number') return config.cache;
  if (typeof config?.cache === 'object' && typeof config.cache.ttl === 'number') {
    return config.cache.ttl;
  }

  return TTL_BY_PATH.find((entry) => entry.pattern.test(path))?.ttl ?? DEFAULT_GET_CACHE_TTL_MS;
};

const shouldCacheGet = (url: string, config?: AxiosRequestConfig) => {
  if (config?.cache === false) return false;
  const path = normalizePath(url);
  return !NO_CACHE_PATHS.some((pattern) => pattern.test(path)) && getCacheTtl(path, config) > 0;
};

const buildCacheKey = async (url: string, config?: AxiosRequestConfig) => {
  const path = normalizePath(url);
  const customKey = typeof config?.cache === 'object' ? config.cache.key : undefined;
  const accessToken = await getStoredAccessToken();
  return [
    customKey || path,
    url.includes('?') ? url.split('?')[1] : '',
    stableStringify(config?.params),
    tokenScope(accessToken),
  ].join('::');
};

const rememberResponse = (key: string, ttl: number, response: AxiosResponse) => {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }

  responseCache.set(key, {
    expiresAt: Date.now() + ttl,
    response,
  });
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept:         'application/json',
  },
});

const originalGet = api.get.bind(api) as typeof api.get;

api.get = async <T = any, R = AxiosResponse<T>, D = any>(
  url: string,
  config?: AxiosRequestConfig<D>,
): Promise<R> => {
  if (!shouldCacheGet(url, config)) {
    return originalGet<T, R, D>(url, config);
  }

  const path = normalizePath(url);
  const ttl = getCacheTtl(path, config);
  const key = await buildCacheKey(url, config);
  const cached = responseCache.get(key);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.response as R;
  }

  const pending = inFlightGets.get(key);
  if (pending) return pending as Promise<R>;

  const request = originalGet<T, AxiosResponse<T>, D>(url, config)
    .then((response) => {
      rememberResponse(key, ttl, response);
      return response;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, request);
  return request as Promise<R>;
};

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getStoredAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{ resolve: (t: string) => void; reject: (e: unknown) => void }> = [];

type AuthSyncHandlers = {
  onTokensRefreshed?: (accessToken: string, refreshToken: string) => void;
  onSessionExpired?: () => void;
};

let authSyncHandlers: AuthSyncHandlers = {};

export const registerAuthSyncHandlers = (handlers: AuthSyncHandlers) => {
  authSyncHandlers = { ...authSyncHandlers, ...handlers };
};

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase();
    if (method && method !== 'get') clearApiCache();
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint = requestUrl.includes('/auth/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getStoredRefreshToken();
        if (!refreshToken) {
          return Promise.reject(error);
        }

        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        const newAccessToken = data.data.accessToken;

        await appStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken);
        await appStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.data.refreshToken);
        setApiAuthTokens(newAccessToken, data.data.refreshToken);
        authSyncHandlers.onTokensRefreshed?.(newAccessToken, data.data.refreshToken);

        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        await appStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        await appStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        await appStorage.removeItem(STORAGE_KEYS.USER);
        clearApiAuthState();
        authSyncHandlers.onSessionExpired?.();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
