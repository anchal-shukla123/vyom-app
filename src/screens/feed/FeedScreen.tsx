import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '@/components/layout/AppHeader';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import ForYouFeed from '@/screens/feed/ForYouFeed';
import FollowingFeed from '@/screens/feed/FollowingFeed';
import ReelsFeed from '@/screens/feed/ReelsFeed';
import LocalFeed from '@/screens/feed/LocalFeed';
import { useAppTheme } from '@/store/themeStore';

const TABS = ['For You', 'Following', 'Reels', 'Local'] as const;
type FeedTab = typeof TABS[number];

export default function FeedScreen() {
  const appTheme = useAppTheme();
  const [activeTab, setActiveTab] = useState<FeedTab>('For You');

  const renderFeed = useCallback(() => {
    if (activeTab === 'Following') return <FollowingFeed />;
    if (activeTab === 'Reels') return <ReelsFeed />;
    if (activeTab === 'Local') return <LocalFeed />;
    return <ForYouFeed />;
  }, [activeTab]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <StatusBar barStyle={appTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={appTheme.colors.surface} />

      <AppHeader />

      <View style={[styles.tabBar, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={styles.tab}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, { color: appTheme.colors.subtle }, active && styles.tabTextActive]}>{tab}</Text>
              {active && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={[styles.feedBody, { backgroundColor: appTheme.colors.background }]}>{renderFeed()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: Spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray100,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing[3],
    position: 'relative',
  },
  tabText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textTertiary },
  tabTextActive: { color: Colors.primary },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: '22%',
    right: '22%',
    height: 3,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  feedBody: { flex: 1, backgroundColor: Colors.gray50 },
});
