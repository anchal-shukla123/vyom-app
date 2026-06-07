import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
type NotificationsModule = typeof import('expo-notifications');

type NotificationData = {
  conversationId?: string;
  sellerId?: string;
  sellerName?: string;
  sellerColor?: string;
  routeTo?: string;
  routeParams?: Record<string, unknown>;
};

type PushRegistrar = (payload: { token: string; platform: 'android' | 'ios' }) => Promise<unknown>;

let lastSyncedKey: string | null = null;
let notificationsModulePromise: Promise<NotificationsModule | null> | null = null;
let isNotificationHandlerSet = false;

const isExpoGoAndroid = () =>
  Platform.OS === 'android' && Constants.executionEnvironment === 'storeClient';

const getNotificationsModule = async (): Promise<NotificationsModule | null> => {
  if (Platform.OS === 'web' || isExpoGoAndroid()) return null;
  if (!notificationsModulePromise) {
    notificationsModulePromise = import('expo-notifications')
      .then((module) => module)
      .catch(() => null);
  }
  return notificationsModulePromise;
};

const ensureNotificationHandler = async () => {
  if (isNotificationHandlerSet) return;
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  isNotificationHandlerSet = true;
};

const getProjectId = () => {
  const expoProjectId = Constants.expoConfig?.extra?.eas?.projectId;
  const easProjectId = Constants.easConfig?.projectId;
  return easProjectId ?? expoProjectId ?? null;
};

export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  if (Platform.OS === 'web' || !Device.isDevice) return null;

  const Notifications = await getNotificationsModule();
  if (!Notifications) return null;
  await ensureNotificationHandler();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('messages-and-alerts', {
      name: 'Messages and alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 120, 250],
      lightColor: '#FF4D6D',
      sound: 'default',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== 'granted') return null;

  const projectId = getProjectId();
  if (!projectId) return null;

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
};

export const syncPushToken = async (registerPushToken: PushRegistrar) => {
  const token = await registerForPushNotificationsAsync();
  if (!token) return null;

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const syncKey = `${platform}:${token}`;
  if (syncKey === lastSyncedKey) return token;

  await registerPushToken({ token, platform });
  lastSyncedKey = syncKey;
  return token;
};

export const addNotificationResponseListener = (
  callback: (data: NotificationData) => void
) => {
  let remove = () => {};

  void (async () => {
    const Notifications = await getNotificationsModule();
    if (!Notifications) return;
    await ensureNotificationHandler();
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      callback((response.notification.request.content.data ?? {}) as NotificationData);
    });
    remove = () => subscription.remove();
  })();

  return {
    remove: () => remove(),
  };
};
