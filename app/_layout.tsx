import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SplashScreen } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Colors } from '@/constants';
import { accountService } from '@/services/accountService';
import { cartService } from '@/services/cartService';
import { fetchForYouFeed } from '@/services/feedService';
import { productService } from '@/services/productService';
import { addNotificationResponseListener, syncPushToken } from '@/services/pushNotificationService';
import { ToastProvider } from '@/components/common/Toast';
import { queryClient } from '@/lib/queryClient';
import { QueryProvider } from '@/providers/QueryProvider';
import { syncCacheVersionsInBackground } from '@/utils/cacheVersions';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrate     = useAuthStore((s) => s.hydrate);
  const isHydrated  = useAuthStore((s) => s.isHydrated);
  const user        = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrateTheme = useThemeStore((s) => s.hydrateTheme);
  const appTheme = useAppTheme();

  const router   = useRouter();
  const segments = useSegments();

  useEffect(() => { hydrate(); }, []);
  useEffect(() => { hydrateTheme(); }, [hydrateTheme]);

  useEffect(() => {
    if (!accessToken || !user) return;
    syncPushToken(accountService.registerPushToken).catch(() => null);
    syncCacheVersionsInBackground();
    queryClient.prefetchQuery({ queryKey: ['feed', 'for-you', 20], queryFn: () => fetchForYouFeed(20) });
    queryClient.prefetchQuery({ queryKey: ['products', 'featured', 8, null, null], queryFn: () => productService.getFeatured(8, { latitude: null, longitude: null }) });
    queryClient.prefetchQuery({ queryKey: ['categories'], queryFn: () => productService.getCategories() });
    queryClient.prefetchQuery({ queryKey: ['account-dashboard'], queryFn: () => accountService.getDashboard() });
    queryClient.prefetchQuery({ queryKey: ['cart'], queryFn: () => cartService.getCart() });
    queryClient.prefetchQuery({ queryKey: ['orders', 'all'], queryFn: () => import('@/services/orderWishlistService').then(({ orderWishlistService }) => orderWishlistService.getOrders()) });
  }, [accessToken, user]);

  useEffect(() => {
    const subscription = addNotificationResponseListener((data) => {
      if (data.conversationId) {
        router.push({
          pathname: '/inbox/chat/[conversationId]',
          params: {
            conversationId: data.conversationId,
            sellerId: typeof data.sellerId === 'string' ? data.sellerId : undefined,
            sellerName: typeof data.sellerName === 'string' ? data.sellerName : 'Chat',
            sellerColor: typeof data.sellerColor === 'string' ? data.sellerColor : Colors.primary,
          },
        });
        return;
      }

      if (typeof data.routeTo === 'string' && data.routeTo.startsWith('/')) {
        router.push({
          pathname: data.routeTo as never,
          params: (data.routeParams ?? {}) as never,
        });
      }
    });

    return () => subscription.remove();
  }, [router]);

  useEffect(() => {
    if (!isHydrated) return;
    SplashScreen.hideAsync();
    const inAuth    = segments[0] === '(auth)';
    const isLoggedIn = !!accessToken && !!user;
    if (isLoggedIn && inAuth)  router.replace('/(tabs)');
    else if (!isLoggedIn && !inAuth) router.replace('/(auth)/login');
  }, [accessToken, isHydrated, router, segments, user]);

  return (
    <QueryProvider>
      <ThemeProvider value={appTheme.isDark ? DarkTheme : DefaultTheme}>
        <ToastProvider>
      <Stack>
      {/* Auth screens */}
      <Stack.Screen name="(auth)"        options={{ headerShown: false }} />

      {/* Main tabs */}
      <Stack.Screen name="(tabs)"        options={{ headerShown: false }} />

      {/* Create post — slides up as a modal */}
      <Stack.Screen
        name="create-post"
        options={{
          headerShown:  false,
          presentation: 'modal',
          animation:    'slide_from_bottom',
          contentStyle: { backgroundColor: appTheme.colors.surface },
        }}
      />
      <Stack.Screen
        name="create-story"
        options={{
          headerShown: false,
          presentation: 'modal',
          animation: 'slide_from_bottom',
          contentStyle: { backgroundColor: '#0B0B10' },
        }}
      />
      <Stack.Screen
        name="story-viewer"
        options={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: '#000000' },
        }}
      />

      <Stack.Screen
        name="saved-posts"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="seller-dashboard"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="create-squad-deal"
        options={{
          headerShown: false,
          presentation: 'modal',
          animation: 'slide_from_bottom',
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="squad-deal/[id]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="product/[productId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.surface },
        }}
      />
      <Stack.Screen
        name="try-on/[productId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="visual-search"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="checkout"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="cart"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="order-confirmed"
        options={{
          headerShown: false,
          gestureEnabled: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="orders/[orderId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="orders/[orderId]/refund"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="refunds/index"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="refunds/[id]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <Stack.Screen
        name="seller/[sellerId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.surface },
        }}
      />
      <Stack.Screen
        name="livestream/[sessionId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: '#09060B' },
        }}
      />
      <Stack.Screen
        name="livestream/host/[sessionId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: '#09060B' },
        }}
      />
      <Stack.Screen
        name="inbox/chat/[conversationId]"
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: appTheme.colors.surface },
        }}
      />
      </Stack>
        </ToastProvider>
      </ThemeProvider>
    </QueryProvider>
  );
}
