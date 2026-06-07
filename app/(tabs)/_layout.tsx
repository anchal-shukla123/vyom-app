import { Tabs } from 'expo-router';
import CustomTabBar from '@/components/layout/CustomTabBar';
import { useAppTheme } from '@/store/themeStore';

export default function TabsLayout() {
  const appTheme = useAppTheme();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: appTheme.colors.background },
      }}
    >
      <Tabs.Screen name="index"    options={{ title: 'Home'     }} />
      <Tabs.Screen name="feed"     options={{ title: 'Feed'     }} />
      <Tabs.Screen name="squad-deals" options={{ title: 'Deals', href: null }} />
      <Tabs.Screen name="inbox"    options={{ title: 'Inbox'    }} />
      <Tabs.Screen name="orders"   options={{ title: 'Orders', href: null }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', href: null }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
