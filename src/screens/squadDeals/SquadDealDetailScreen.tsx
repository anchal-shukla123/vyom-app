import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  NativeModules,
  ScrollView,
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
import { useSquadDeal, useJoinSquadDeal } from '@/hooks/useSquadDeals';
import { useBuyerLocation } from '@/hooks/useBuyerLocation';
import { useUser } from '@/store/authStore';
import { useSquadDealsStore } from '@/store/squadDealsStore';

type RazorpayNativeModule = { open?: (options: Record<string, unknown>) => void };

const formatPrice = (value: number) =>
  `Rs ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const formatCountdown = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const canOpenRazorpayCheckout = () => {
  try {
    const nativeModules = NativeModules as typeof NativeModules & { RNRazorpayCheckout?: RazorpayNativeModule | null };
    const turboRegistry = TurboModuleRegistry as unknown as { get?: (name: string) => RazorpayNativeModule | null };
    return typeof RazorpayCheckout?.open === 'function'
      && typeof (nativeModules.RNRazorpayCheckout ?? turboRegistry.get?.('RNRazorpayCheckout'))?.open === 'function';
  } catch {
    return false;
  }
};

export default function SquadDealDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const user = useUser();
  const { location } = useBuyerLocation();
  const { deal, loading, error, refetch } = useSquadDeal(id, {
    latitude: location?.latitude,
    longitude: location?.longitude,
  });
  const { startJoinDeal, confirmJoinDeal, joining } = useJoinSquadDeal();
  const shareDeal = useSquadDealsStore((state) => state.shareDeal);
  const [sharing, setSharing] = useState(false);

  const handleJoin = async () => {
    if (!deal) return;
    if (deal.is_joined) return;
    if (!canOpenRazorpayCheckout()) {
      Alert.alert('Payment unavailable', 'Razorpay is not available in this app build.');
      return;
    }

    try {
      const session = await startJoinDeal(deal.id);
      const response = await RazorpayCheckout.open({
        key: session.payment.razorpayKeyId,
        amount: Math.round(session.payment.amount * 100),
        currency: session.payment.currency || 'INR',
        name: 'Vyom Squad Deals',
        description: deal.title,
        order_id: session.payment.razorpayOrderId,
        prefill: { name: user?.name, email: user?.email, contact: user?.mobile },
        theme: { color: Colors.primary },
      });
      await confirmJoinDeal(deal.id, {
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      });
      await refetch();
      Alert.alert('Joined', 'Your payment is authorized. The order unlocks when the squad fills.');
    } catch (err: any) {
      Alert.alert('Join failed', err?.message ?? 'Payment could not be completed.');
    }
  };

  const handleShare = async () => {
    if (!deal) return;
    setSharing(true);
    try {
      const tracked = await shareDeal(deal.id, 'native');
      await Share.share({
        title: deal.title,
        message: `${deal.title} is live on Vyom Squad Deals. Join here: ${tracked.deepLink}`,
        url: tracked.deepLink,
      });
    } catch (err: any) {
      Alert.alert('Share failed', err?.message ?? 'Unable to share this squad deal.');
    } finally {
      setSharing(false);
    }
  };

  if (loading && !deal) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={Colors.primary} />
      </SafeAreaView>
    );
  }

  if (!deal) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.emptyTitle}>Squad deal unavailable</Text>
        <Text style={styles.emptyText}>{error ?? 'Pull back and try another deal.'}</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const imageUri = deal.cover_image || deal.product.images[0];
  const progress = Math.min(100, Math.max(0, deal.progress_percent));
  const canJoin = deal.status === 'ACTIVE' && !deal.is_joined;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          {imageUri ? <Image source={{ uri: imageUri }} style={styles.heroImage} /> : <View style={styles.heroFallback} />}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backText}>{'<'}</Text>
          </TouchableOpacity>
          <View style={styles.heroPill}><Text style={styles.heroPillText}>{deal.state.replace('_', ' ')}</Text></View>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{deal.title}</Text>
          <Text style={styles.seller}>{deal.seller.business_name || deal.seller.name}</Text>

          <View style={styles.priceCard}>
            <View>
              <Text style={styles.label}>Squad price</Text>
              <Text style={styles.dealPrice}>{formatPrice(deal.deal_price)}</Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={styles.originalPrice}>{formatPrice(deal.original_price)}</Text>
              <Text style={styles.savings}>Save {formatPrice(deal.savings_amount)}</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.meta}>{deal.current_participants}/{deal.target_participants} buyers joined</Text>
            <Text style={styles.meta}>{formatCountdown(deal.seconds_remaining)} left</Text>
          </View>

          <View style={styles.memberGrid}>
            {deal.members.length ? deal.members.map((member) => (
              <View key={member.id} style={styles.member}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{member.name.slice(0, 1).toUpperCase()}</Text></View>
                <Text style={styles.memberName} numberOfLines={1}>{member.name}</Text>
              </View>
            )) : <Text style={styles.meta}>Be the first buyer in this squad.</Text>}
          </View>

          {deal.description ? <Text style={styles.description}>{deal.description}</Text> : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare} disabled={sharing}>
          <Text style={styles.shareText}>{sharing ? 'Sharing' : 'Share'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.joinButton, !canJoin && styles.joinedButton]}
          onPress={handleJoin}
          disabled={!canJoin || joining}
        >
          {joining ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.joinText}>{deal.is_joined ? 'Joined' : deal.status === 'SUCCESSFUL' ? 'Unlocked' : 'Join Squad'}</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, backgroundColor: Colors.gray50, alignItems: 'center', justifyContent: 'center', padding: Spacing[6], gap: Spacing[3] },
  scroll: { paddingBottom: 120 },
  hero: { height: 330, backgroundColor: Colors.gray100 },
  heroImage: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, backgroundColor: Colors.primaryBg },
  backButton: { position: 'absolute', left: Spacing[4], top: Spacing[4], width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: Colors.textPrimary, fontSize: 24, fontWeight: '900', marginTop: -3 },
  heroPill: { position: 'absolute', right: Spacing[4], top: Spacing[4], borderRadius: Radius.full, backgroundColor: 'rgba(15,15,26,0.76)', paddingHorizontal: Spacing[3], paddingVertical: 8 },
  heroPillText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  content: { padding: Spacing[4], gap: Spacing[4] },
  title: { color: Colors.textPrimary, fontSize: 28, fontWeight: '900' },
  seller: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '800' },
  priceCard: { borderRadius: Radius.lg, backgroundColor: Colors.white, padding: Spacing[4], flexDirection: 'row', justifyContent: 'space-between', ...Shadow.sm },
  label: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  dealPrice: { color: Colors.textPrimary, fontSize: 30, fontWeight: '900' },
  originalPrice: { color: Colors.textTertiary, fontSize: FontSize.sm, fontWeight: '800', textDecorationLine: 'line-through' },
  savings: { color: Colors.green, fontSize: FontSize.sm, fontWeight: '900' },
  alignEnd: { alignItems: 'flex-end', justifyContent: 'center' },
  progressTrack: { height: 10, borderRadius: Radius.full, backgroundColor: Colors.gray100, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.green },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[3] },
  meta: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '800' },
  memberGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  member: { width: '23%', alignItems: 'center', gap: Spacing[1] },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '900' },
  memberName: { color: Colors.textSecondary, fontSize: 10, fontWeight: '800', maxWidth: '100%' },
  description: { color: Colors.textSecondary, fontSize: FontSize.sm, lineHeight: 22, fontWeight: '700' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing[4], backgroundColor: Colors.white, flexDirection: 'row', gap: Spacing[3], ...Shadow.md },
  shareButton: { minHeight: 52, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing[5], alignItems: 'center', justifyContent: 'center' },
  shareText: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  joinButton: { flex: 1, minHeight: 52, borderRadius: Radius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  joinedButton: { backgroundColor: Colors.green },
  joinText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900' },
  secondaryButton: { minHeight: 44, borderRadius: Radius.full, backgroundColor: Colors.primary, paddingHorizontal: Spacing[5], alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900' },
  emptyTitle: { color: Colors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  emptyText: { color: Colors.textSecondary, fontSize: FontSize.sm, textAlign: 'center' },
});
