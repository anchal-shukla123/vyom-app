import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  NativeModules,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  TurboModuleRegistry,
  View,
} from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { useSquadDeals, useJoinSquadDeal } from '@/hooks/useSquadDeals';
import { useBuyerLocation } from '@/hooks/useBuyerLocation';
import { useUser } from '@/store/authStore';
import { useSquadDealsStore } from '@/store/squadDealsStore';
import type { SquadDeal } from '@/types/squadDeal.types';

type RazorpayNativeModule = {
  open?: (options: Record<string, unknown>) => void;
};

const TABS = [
  { key: 'nearby', label: 'Nearby' },
  { key: 'trending', label: 'Trending' },
  { key: 'endingSoon', label: 'Ending Soon' },
  { key: 'joined', label: 'Joined' },
] as const;

const formatPrice = (value: number) =>
  `Rs ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const formatDistance = (value: number | null) =>
  value === null ? 'Near you' : `${value.toLocaleString('en-IN', { maximumFractionDigits: 1 })} km`;

const formatCountdown = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const getRazorpayNativeModule = () => {
  try {
    const nativeModules = NativeModules as typeof NativeModules & {
      RNRazorpayCheckout?: RazorpayNativeModule | null;
    };
    const turboRegistry = TurboModuleRegistry as unknown as {
      get?: (name: string) => RazorpayNativeModule | null;
    };

    return nativeModules.RNRazorpayCheckout ?? turboRegistry.get?.('RNRazorpayCheckout') ?? null;
  } catch {
    return null;
  }
};

const canOpenRazorpayCheckout = () =>
  typeof RazorpayCheckout?.open === 'function'
  && typeof getRazorpayNativeModule()?.open === 'function';

const getPaymentErrorMessage = (err: any) => {
  const message = err?.description || err?.message || '';
  if (String(message).includes('RNRazorpayCheckout')) {
    return 'Razorpay is not available in this app build. Use a dev or production build with Razorpay included.';
  }
  return message || 'Payment could not be completed.';
};

export default function SquadDealsScreen() {
  const router = useRouter();
  const user = useUser();
  const { location } = useBuyerLocation();
  const [tab, setTab] = useState<typeof TABS[number]['key']>('nearby');
  const mode = tab === 'nearby' ? 'nearby' : tab;
  const { deals, loading, error, refetch } = useSquadDeals({
    latitude: location?.latitude,
    longitude: location?.longitude,
    mode,
  });
  const { startJoinDeal, confirmJoinDeal, joining } = useJoinSquadDeal();
  const shareDeal = useSquadDealsStore((state) => state.shareDeal);
  const [activeJoinId, setActiveJoinId] = useState<string | null>(null);

  const visibleDeals = useMemo(() => {
    if (tab !== 'joined') return deals;
    return deals.filter((deal) => deal.is_joined);
  }, [deals, tab]);

  const openDeal = (deal: SquadDeal) => {
    router.push({ pathname: '/squad-deal/[id]', params: { id: deal.id } });
  };

  const handleJoin = async (deal: SquadDeal) => {
    if (deal.is_joined) {
      openDeal(deal);
      return;
    }
    if (!canOpenRazorpayCheckout()) {
      Alert.alert('Payment unavailable', 'Razorpay is not available in this app build.');
      return;
    }

    setActiveJoinId(deal.id);
    try {
      const session = await startJoinDeal(deal.id);
      const response = await RazorpayCheckout.open({
        key: session.payment.razorpayKeyId,
        amount: Math.round(session.payment.amount * 100),
        currency: session.payment.currency || 'INR',
        name: 'Vyom Squad Deals',
        description: deal.title,
        order_id: session.payment.razorpayOrderId,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.mobile,
        },
        theme: { color: Colors.primary },
      });
      await confirmJoinDeal(deal.id, {
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      });
      Alert.alert('Joined', 'You are in. Share the deal to unlock it faster.');
    } catch (err: any) {
      Alert.alert('Join failed', getPaymentErrorMessage(err));
    } finally {
      setActiveJoinId(null);
    }
  };

  const handleShare = async (deal: SquadDeal) => {
    try {
      const tracked = await shareDeal(deal.id, 'native');
      await Share.share({
        message: `${deal.title} is live on Vyom Squad Deals. Join here: ${tracked.deepLink}`,
        url: tracked.deepLink,
        title: deal.title,
      });
    } catch (err: any) {
      Alert.alert('Share failed', err?.message ?? 'Unable to share this squad deal.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Group buying</Text>
          <Text style={styles.title}>Squad Deals</Text>
        </View>
        <View style={styles.headerActions}>
          {user?.role === 'seller' ? (
            <TouchableOpacity style={styles.createButton} onPress={() => router.push('/create-squad-deal')}>
              <Text style={styles.createText}>Create</Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.fireBadge}>
            <Text style={styles.fireIcon}>F</Text>
            <Text style={styles.fireText}>{deals.filter((deal) => deal.state === 'LAST_SPOT' || deal.state === 'EXPIRING_SOON').length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.tabRow}>
        {TABS.map((item) => {
          const selected = item.key === tab;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tab, selected && styles.tabActive]}
              onPress={() => setTab(item.key)}
              activeOpacity={0.78}
            >
              <Text style={[styles.tabText, selected && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={visibleDeals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={Colors.primary} />}
        ListEmptyComponent={loading ? <SkeletonList /> : <EmptyState />}
        renderItem={({ item }) => (
          <SquadDealCard
            deal={item}
            joining={joining && activeJoinId === item.id}
            onPress={() => openDeal(item)}
            onJoin={() => handleJoin(item)}
            onShare={() => handleShare(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

function SquadDealCard({
  deal,
  joining,
  onPress,
  onJoin,
  onShare,
}: {
  deal: SquadDeal;
  joining: boolean;
  onPress: () => void;
  onJoin: () => void;
  onShare: () => void;
}) {
  const progress = Math.min(100, Math.max(0, deal.progress_percent));
  const imageUri = deal.cover_image || deal.product.images[0];
  const ctaLabel = deal.status === 'SUCCESSFUL'
    ? 'Unlocked'
    : deal.is_joined
      ? 'Joined'
      : deal.state === 'LAST_SPOT'
        ? 'Grab last spot'
        : 'Join';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.86}>
      <View style={styles.imageWrap}>
        {imageUri ? <Image source={{ uri: imageUri }} style={styles.image} /> : <View style={styles.imageFallback}><Text style={styles.imageFallbackText}>SD</Text></View>}
        <View style={styles.statePill}>
          <Text style={styles.stateText}>{deal.state.replace('_', ' ')}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.rowBetween}>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.cardTitle} numberOfLines={2}>{deal.title}</Text>
            <Text style={styles.sellerText} numberOfLines={1}>{deal.seller.business_name || deal.seller.name}</Text>
          </View>
          <Text style={styles.distance}>{formatDistance(deal.distance_km)}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.dealPrice}>{formatPrice(deal.deal_price)}</Text>
          <Text style={styles.originalPrice}>{formatPrice(deal.original_price)}</Text>
          <Text style={styles.savings}>{Math.round(deal.discount_percent)}% off</Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.meta}>{deal.current_participants}/{deal.target_participants} joined</Text>
          <Text style={styles.meta}>{formatCountdown(deal.seconds_remaining)} left</Text>
        </View>

        <View style={styles.memberRow}>
          <View style={styles.avatars}>
            {deal.members.slice(0, 4).map((member, index) => (
              <View key={member.id} style={[styles.avatar, { marginLeft: index ? -8 : 0 }]}>
                <Text style={styles.avatarText}>{member.name.slice(0, 1).toUpperCase()}</Text>
              </View>
            ))}
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.shareButton} onPress={onShare} activeOpacity={0.78}>
              <Text style={styles.shareText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.joinButton, (deal.is_joined || deal.status === 'SUCCESSFUL') && styles.joinedButton]}
              onPress={onJoin}
              disabled={joining || deal.status !== 'ACTIVE'}
              activeOpacity={0.82}
            >
              {joining ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.joinText}>{ctaLabel}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function SkeletonList() {
  const pulse = useMemo(() => new Animated.Value(0.45), []);
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 680, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 680, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse]);

  return (
    <View style={styles.skeletonStack}>
      {[0, 1, 2].map((item) => (
        <Animated.View key={item} style={[styles.skeleton, { opacity: pulse }]} />
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>No squad deals yet</Text>
      <Text style={styles.emptyText}>Pull to refresh or check a different filter.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  header: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  title: { color: Colors.textPrimary, fontSize: 30, fontWeight: '900' },
  fireBadge: {
    minWidth: 54,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: '#FFD09A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  createButton: { minHeight: 42, borderRadius: Radius.full, backgroundColor: Colors.primary, paddingHorizontal: Spacing[4], alignItems: 'center', justifyContent: 'center' },
  createText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  fireIcon: { color: Colors.amber, fontSize: FontSize.sm, fontWeight: '900' },
  fireText: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: Spacing[2], paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  tab: { borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing[3], paddingVertical: 9 },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900' },
  tabTextActive: { color: Colors.white },
  error: { marginHorizontal: Spacing[4], color: Colors.error, fontSize: FontSize.xs, fontWeight: '800' },
  list: { padding: Spacing[4], paddingBottom: 110, gap: Spacing[4] },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.md },
  imageWrap: { height: 178, backgroundColor: Colors.gray100 },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryBg },
  imageFallbackText: { color: Colors.primary, fontSize: 26, fontWeight: '900' },
  statePill: { position: 'absolute', left: Spacing[3], top: Spacing[3], borderRadius: Radius.full, backgroundColor: 'rgba(15,15,26,0.78)', paddingHorizontal: Spacing[3], paddingVertical: 7 },
  stateText: { color: Colors.white, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  cardBody: { padding: Spacing[4], gap: Spacing[3] },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing[3] },
  cardTitleWrap: { flex: 1, minWidth: 0 },
  cardTitle: { color: Colors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  sellerText: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '800', marginTop: 2 },
  distance: { color: Colors.green, fontSize: FontSize.xs, fontWeight: '900' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing[2], flexWrap: 'wrap' },
  dealPrice: { color: Colors.textPrimary, fontSize: FontSize.xl, fontWeight: '900' },
  originalPrice: { color: Colors.textTertiary, fontSize: FontSize.sm, fontWeight: '800', textDecorationLine: 'line-through' },
  savings: { color: Colors.green, fontSize: FontSize.xs, fontWeight: '900' },
  progressTrack: { height: 9, borderRadius: Radius.full, backgroundColor: Colors.gray100, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: Radius.full, backgroundColor: Colors.green },
  meta: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '800' },
  memberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing[3] },
  avatars: { flexDirection: 'row', minWidth: 72 },
  avatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: Colors.white, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.white, fontSize: 11, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: Spacing[2] },
  shareButton: { minHeight: 42, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing[4], alignItems: 'center', justifyContent: 'center' },
  shareText: { color: Colors.textPrimary, fontSize: FontSize.xs, fontWeight: '900' },
  joinButton: { minWidth: 104, minHeight: 42, borderRadius: Radius.full, backgroundColor: Colors.primary, paddingHorizontal: Spacing[4], alignItems: 'center', justifyContent: 'center' },
  joinedButton: { backgroundColor: Colors.green },
  joinText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  skeletonStack: { gap: Spacing[4] },
  skeleton: { height: 300, borderRadius: Radius.lg, backgroundColor: Colors.gray200 },
  empty: { alignItems: 'center', padding: Spacing[8], gap: Spacing[2] },
  emptyTitle: { color: Colors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  emptyText: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '700', textAlign: 'center' },
});
