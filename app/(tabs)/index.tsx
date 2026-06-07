import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AppHeader from '@/components/layout/AppHeader';
import ProductsSection from '@/components/products/ProductsSection';
import StoryRing from '@/components/stories/StoryRing';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { useBuyerLocation } from '@/hooks/useBuyerLocation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { livestreamService } from '@/services/livestreamService';
import { useAppTheme } from '@/store/themeStore';
import { LivestreamSession } from '@/types/livestream.types';
import { Product } from '@/types/product.types';
import { saveSearchTerm } from '@/utils/searchHistory';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const LIVE_CARD_WIDTH = (SCREEN_WIDTH - Spacing[5] * 2 - Spacing[3]) / 2.35;

const LIVE_THEMES = [
  { color: '#FADADD', badge: Colors.primary },
  { color: '#E8DEF8', badge: '#9B59B6' },
  { color: '#D5F5E3', badge: '#27AE60' },
  { color: '#FDEBD0', badge: '#F39C12' },
];

export default function HomeScreen() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const { location } = useBuyerLocation();
  const [searchText, setSearchText] = useState('');
  const debouncedSearchText = useDebouncedValue(searchText, 350);
  const [liveSessions, setLiveSessions] = useState<LivestreamSession[]>([]);

  useEffect(() => {
    let alive = true;

    livestreamService.getLiveSessions({ limit: 10 })
      .then((sessions) => {
        if (!alive) return;
        setLiveSessions(sessions);
      })
      .catch(() => {
        if (!alive) return;
        setLiveSessions([]);
      });

    return () => {
      alive = false;
    };
  }, []);

  const openProduct = useCallback((product: Product) => {
    router.push({
      pathname: '/product/[productId]',
      params: { productId: product.id },
    });
  }, [router]);

  const openLive = useCallback((sessionId: string) => {
    router.push({
      pathname: '/livestream/[sessionId]',
      params: { sessionId },
    });
  }, [router]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <AppHeader
        searchValue={searchText}
        onSearchChange={setSearchText}
        onSearchSubmit={() => saveSearchTerm(searchText)}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <StoryRing />

        <TouchableOpacity
          activeOpacity={0.86}
          style={[styles.visualSearchCta, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}
          onPress={() => router.push('/visual-search')}
        >
          <View style={styles.visualIcon}>
            <Text style={styles.visualIconText}>[]</Text>
          </View>
          <View style={styles.visualCopy}>
            <Text style={[styles.visualTitle, { color: appTheme.colors.text }]}>Search By Image</Text>
            <Text style={[styles.visualSubtitle, { color: appTheme.colors.muted }]}>Snap or upload a product photo</Text>
          </View>
          <Text style={[styles.visualArrow, { color: appTheme.colors.text }]}>{'>'}</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.liveDot} />
            <Text style={[styles.sectionTitle, { color: appTheme.colors.text }]}>Live Now</Text>
          </View>

          {liveSessions.length ? (
            <FlatList
              horizontal
              data={liveSessions}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.liveRow}
              renderItem={({ item, index }) => (
                <LiveCard item={item} theme={LIVE_THEMES[index % LIVE_THEMES.length]} isDark={appTheme.isDark} onPress={() => openLive(item.id)} />
              )}
            />
          ) : (
            <View style={[styles.liveEmpty, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
              <Text style={[styles.liveEmptyText, { color: appTheme.colors.muted }]}>No sellers are live right now. New drops show up here.</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.pinEmoji}>📍</Text>
            <Text style={[styles.sectionTitle, { color: appTheme.colors.text }]}>Trending Products</Text>
          </View>
          <ProductsSection
            title=""
            mode="trending"
            searchQuery={debouncedSearchText}
            location={location}
            onProductPress={openProduct}
          />
        </View>

        <ProductsSection
          title="For You"
          mode="for-you"
          searchQuery={debouncedSearchText}
          location={location}
          onProductPress={openProduct}
        />

        <View style={{ height: Spacing[10] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function LiveCard({
  item,
  theme,
  isDark,
  onPress,
}: {
  item: LivestreamSession;
  theme: { color: string; badge: string };
  isDark: boolean;
  onPress: () => void;
}) {
  const cardColor = isDark ? '#141B26' : theme.color;
  const titleColor = isDark ? Colors.white : Colors.textPrimary;
  const sellerColor = isDark ? '#A7B0C0' : Colors.textTertiary;
  return (
    <TouchableOpacity activeOpacity={0.86} style={[styles.liveCard, { backgroundColor: cardColor, borderColor: isDark ? '#252C38' : 'transparent' }]} onPress={onPress}>
      <View style={[styles.liveBadge, { backgroundColor: theme.badge }]}>
        <Text style={styles.liveBadgeText}>LIVE</Text>
      </View>

      <View style={styles.liveArt}>
        <View style={[styles.liveArtShape, { borderColor: theme.badge }]} />
      </View>

      <View style={styles.liveViewers}>
        <View style={styles.liveViewDot} />
        <Text style={styles.liveViewText}>{formatViewers(item.viewerCount)}</Text>
      </View>

      <View style={styles.liveInfo}>
        <Text style={[styles.liveSeller, { color: sellerColor }]}>{item.sellerName}</Text>
        <Text numberOfLines={1} style={[styles.liveTitle, { color: titleColor }]}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  );
}

function formatViewers(count: number) {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  scroll: { paddingBottom: Spacing[4] },
  section: { marginBottom: Spacing[5] },
  visualSearchCta: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[5],
    minHeight: 70,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    ...Shadow.sm,
  },
  visualIcon: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  visualIconText: {
    color: Colors.primary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  visualCopy: { flex: 1, minWidth: 0 },
  visualTitle: { fontSize: FontSize.base, fontWeight: '900' },
  visualSubtitle: { fontSize: FontSize.xs, fontWeight: '800', marginTop: 3 },
  visualArrow: { fontSize: FontSize.lg, fontWeight: '900' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[3],
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '800',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  pinEmoji: { fontSize: 16 },
  liveRow: { paddingHorizontal: Spacing[5], gap: Spacing[3] },
  liveCard: {
    width: LIVE_CARD_WIDTH,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    paddingBottom: Spacing[3],
    borderWidth: 1,
    ...Shadow.sm,
  },
  liveBadge: {
    position: 'absolute',
    top: Spacing[2],
    left: Spacing[2],
    zIndex: 2,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  liveBadgeText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  liveArt: {
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveArtShape: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 2,
  },
  liveViewers: {
    position: 'absolute',
    right: Spacing[2],
    bottom: Spacing[8] + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  liveViewDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FF4D6D',
  },
  liveViewText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  liveInfo: {
    paddingHorizontal: Spacing[3],
    marginTop: Spacing[1],
  },
  liveSeller: {
    fontSize: FontSize.xs,
    marginBottom: 2,
  },
  liveTitle: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  liveEmpty: {
    marginHorizontal: Spacing[5],
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
  },
  liveEmptyText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
});
