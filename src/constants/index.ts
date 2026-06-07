import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

export * from './colors';
export * from './typography';

export const Spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#FF4D6D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
} as const;

const PROD_API_BASE_URL = 'https://vyom-e260.onrender.com/api/v1';
const DEPLOYED_API_HOST = 'vyom-e260.onrender.com';
const DEV_API_PORT = '5000';
const LOCAL_API_BASE_URL = `http://localhost:${DEV_API_PORT}/api/v1`;
const APP_SCHEME = 'vyom';

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const isLanHost = (host: string) =>
  /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.endsWith('.local');

const normalizeHost = (value?: string | null) => {
  const raw = value?.split(',')[0]?.trim();
  if (!raw) return null;

  const withoutProtocol = raw.replace(/^[a-z]+:\/\//i, '');
  const authority = withoutProtocol.split('/')[0];
  const host = authority.split(':')[0];

  return host || null;
};

const getExpoHost = () => {
  const constants = Constants as typeof Constants & {
    manifest?: { debuggerHost?: string; hostUri?: string };
    manifest2?: {
      extra?: {
        expoClient?: { hostUri?: string };
        expoGo?: { debuggerHost?: string };
      };
    };
  };
  const manifestHost = normalizeHost(
    Constants.expoConfig?.hostUri
      ?? constants.manifest?.hostUri
      ?? constants.manifest?.debuggerHost
      ?? constants.manifest2?.extra?.expoClient?.hostUri
      ?? constants.manifest2?.extra?.expoGo?.debuggerHost
  );

  if (manifestHost) return manifestHost;

  try {
    const bundleUrl = Linking.createURL('/', { scheme: APP_SCHEME });
    return normalizeHost(new URL(bundleUrl).host);
  } catch {
    return null;
  }
};

const isDeployedApiUrl = (value: string) => {
  try {
    return new URL(value).hostname === DEPLOYED_API_HOST;
  } catch {
    return false;
  }
};

const resolveDevApiBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const useDeployedApi = process.env.EXPO_PUBLIC_USE_DEPLOYED_API === '1';
  const expoHost = getExpoHost();

  if (envUrl && !(isDeployedApiUrl(envUrl) && !useDeployedApi)) {
    try {
      const env = new URL(envUrl);
      const envHost = env.hostname;

      if (
        expoHost
        && isLanHost(expoHost)
        && (
          envHost === 'localhost'
          || envHost === '127.0.0.1'
          || isLanHost(envHost)
        )
      ) {
        return `http://${expoHost}:${env.port || DEV_API_PORT}/api/v1`;
      }

      return trimTrailingSlash(envUrl);
    } catch {
      return trimTrailingSlash(envUrl);
    }
  }

  return LOCAL_API_BASE_URL;
};

export const API_BASE_URL = __DEV__
  ? resolveDevApiBaseUrl()
  : PROD_API_BASE_URL;

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'vyom_access_token',
  REFRESH_TOKEN: 'vyom_refresh_token',
  USER: 'vyom_user',
} as const;

export const GOOGLE_EXPO_CLIENT_ID = '16562910590-klfs2e2b2geebt4prlgp3r53b6ba7k9m.apps.googleusercontent.com';
export const GOOGLE_IOS_CLIENT_ID = '16562910590-i17ehmh7tc6o8t8fkhhn2573knall7qu.apps.googleusercontent.com';
export const GOOGLE_ANDROID_CLIENT_ID = '16562910590-g46op05jm4251hpmp7o7638i5ustbedu.apps.googleusercontent.com';
