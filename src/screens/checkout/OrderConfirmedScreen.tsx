import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { RefundStatusBadge } from '@/components/refunds/RefundTimeline';
import { paymentService } from '@/services/paymentService';
import { useOrderRefundEligibility } from '@/hooks/useRefunds';
import type { OrderDetail } from '@/types/payment.types';

const TRACKING_STEPS = ['placed', 'confirmed', 'packed', 'shipped', 'delivered'];

const TRACKING_LABELS: Record<string, string> = {
  placed: 'Order placed',
  confirmed: 'Seller confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

const PAYMENT_LABELS: Record<string, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  cod: 'Cash on delivery',
  wallet: 'Wallet',
};

const formatPrice = (value: number | string | null | undefined) =>
  `Rs ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function OrderConfirmedScreen({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { eligibility, loading: eligibilityLoading } = useOrderRefundEligibility(orderId);

  const load = useCallback(async () => {
    if (!orderId) {
      setError('Order not found.');
      setLoading(false);
      return;
    }

    try {
      const nextOrder = await paymentService.getOrder(orderId);
      setOrder(nextOrder);
      setError(null);
    } catch (err: any) {
      setError(err?.message ?? 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const latestTrackingIndex = useMemo(() => {
    if (!order?.tracking?.length) return 0;
    const latest = order.tracking[order.tracking.length - 1]?.status;
    if (latest === 'cancelled' || latest === 'returned') return -1;
    return Math.max(TRACKING_STEPS.indexOf(latest), 0);
  }, [order?.tracking]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.centerText}>Loading order</Text>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>{error ?? 'Order not found.'}</Text>
        <Pressable style={styles.primarySmall} onPress={() => router.replace('/(tabs)/orders')}>
          <Text style={styles.primarySmallText}>My orders</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const paymentMethod = order.payment?.method ?? 'cod';
  const isCancelled = order.status === 'cancelled' || order.status === 'returned';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, isCancelled && styles.heroCancelled]}>
          <Text style={styles.heroKicker}>{isCancelled ? 'Order update' : 'Order confirmed'}</Text>
          <Text style={styles.heroTitle}>{order.order_number}</Text>
          <Text style={styles.heroSub}>
            {isCancelled
              ? 'This order is no longer active.'
              : 'Your seller has the order and tracking is live.'}
          </Text>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>{formatPrice(order.total_amount)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment</Text>
          <DetailRow label="Method" value={PAYMENT_LABELS[paymentMethod] ?? paymentMethod} />
          <DetailRow label="Status" value={order.payment_status.toUpperCase()} />
          <DetailRow label="Placed" value={new Date(order.created_at).toLocaleDateString('en-IN')} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Price</Text>
          <DetailRow label="Subtotal" value={formatPrice(order.subtotal)} />
          {order.coupon_code ? <DetailRow label="Coupon" value={order.coupon_code} /> : null}
          {order.discount_amount > 0 ? <DetailRow label="Discount" value={`-${formatPrice(order.discount_amount)}`} /> : null}
          <DetailRow label="Delivery" value={formatPrice(order.delivery_charge)} />
          <DetailRow label="Platform fee" value={formatPrice(order.platform_fee)} />
          <DetailRow label="Final amount" value={formatPrice(order.total_amount)} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items</Text>
          {order.order_items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemCopy}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>
                  Qty {item.quantity}{item.seller_name ? ` - ${item.seller_name}` : ''}
                </Text>
              </View>
              <Text style={styles.itemPrice}>{formatPrice(item.total_price)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Tracking</Text>
          {isCancelled ? (
            <TrackingRow
              label={TRACKING_LABELS[order.status] ?? order.status}
              active
              done
              last
              note={order.tracking[order.tracking.length - 1]?.note ?? null}
            />
          ) : (
            TRACKING_STEPS.map((step, index) => (
              <TrackingRow
                key={step}
                label={TRACKING_LABELS[step]}
                done={index < latestTrackingIndex}
                active={index === latestTrackingIndex}
                last={index === TRACKING_STEPS.length - 1}
                note={order.tracking.find((event) => event.status === step)?.note ?? null}
              />
            ))
          )}
        </View>

        {order.address ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery</Text>
            <Text style={styles.addressTitle}>{order.address.label}</Text>
            <Text style={styles.addressText}>
              {[order.address.recipient, order.address.line1, order.address.line2, order.address.city, order.address.state, order.address.postalCode]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
        ) : null}

        {!isCancelled && order.payment_status === 'paid' ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Refund</Text>
            {eligibilityLoading ? (
              <ActivityIndicator color={Colors.primary} />
            ) : eligibility?.eligible ? (
              <>
                <Text style={styles.refundHint}>Refund available within 7 days of purchase.</Text>
                <Pressable
                  style={styles.refundButton}
                  onPress={() => router.push({ pathname: '/orders/[orderId]/refund', params: { orderId } })}
                >
                  <Text style={styles.refundButtonText}>Request refund</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.refundHint}>{eligibility?.reason ?? 'Refund not available for this order.'}</Text>
            )}

            {eligibility?.refunds?.length ? (
              <View style={styles.refundHistory}>
                <Text style={styles.refundHistoryTitle}>Refund history</Text>
                {eligibility.refunds.map((refund) => (
                  <Pressable
                    key={refund.id}
                    style={styles.refundHistoryRow}
                    onPress={() => router.push({ pathname: '/refunds/[id]', params: { id: refund.id } })}
                  >
                    <View>
                      <Text style={styles.refundHistoryRef}>{refund.refundReference ?? refund.id.slice(0, 8)}</Text>
                      <Text style={styles.refundHistoryAmount}>{formatPrice(refund.requestedAmount)}</Text>
                    </View>
                    <RefundStatusBadge status={refund.refundStatus} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <Pressable onPress={() => router.push('/refunds')}>
              <Text style={styles.refundLink}>View all refunds</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.primaryButton} onPress={() => router.replace('/(tabs)/orders')}>
          <Text style={styles.primaryText}>My orders</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.secondaryText}>Continue shopping</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function TrackingRow({
  label,
  active,
  done,
  last,
  note,
}: {
  label: string;
  active?: boolean;
  done?: boolean;
  last?: boolean;
  note?: string | null;
}) {
  return (
    <View style={styles.trackingRow}>
      <View style={styles.trackingRail}>
        <View style={[styles.trackingDot, (active || done) && styles.trackingDotActive]} />
        {!last ? <View style={[styles.trackingLine, done && styles.trackingLineDone]} /> : null}
      </View>
      <View style={styles.trackingCopy}>
        <Text style={[styles.trackingTitle, active && styles.trackingTitleActive]}>{label}</Text>
        {note ? <Text style={styles.trackingNote}>{note}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    gap: Spacing[3],
    padding: Spacing[5],
  },
  centerText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  errorText: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  primarySmall: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
  },
  primarySmallText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  scroll: {
    paddingBottom: 140,
  },
  hero: {
    backgroundColor: Colors.success,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[8],
    paddingBottom: Spacing[6],
    alignItems: 'center',
  },
  heroCancelled: {
    backgroundColor: Colors.ink,
  },
  heroKicker: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: '900',
    marginTop: Spacing[2],
  },
  heroSub: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: FontSize.sm,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: Spacing[2],
  },
  heroPill: {
    backgroundColor: 'rgba(0,0,0,0.16)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[2],
    marginTop: Spacing[4],
  },
  heroPillText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  card: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray100,
    padding: Spacing[4],
    ...Shadow.sm,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: Spacing[3],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing[3],
    paddingVertical: 7,
  },
  detailLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  detailValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    flex: 1,
    textAlign: 'right',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing[3],
    paddingVertical: Spacing[2],
  },
  itemCopy: {
    flex: 1,
  },
  itemName: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  itemMeta: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 3,
  },
  itemPrice: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  trackingRow: {
    flexDirection: 'row',
    minHeight: 54,
  },
  trackingRail: {
    width: 24,
    alignItems: 'center',
  },
  trackingDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.gray300,
    marginTop: 3,
  },
  trackingDotActive: {
    backgroundColor: Colors.primary,
  },
  trackingLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.gray200,
    marginVertical: 3,
  },
  trackingLineDone: {
    backgroundColor: Colors.primary,
  },
  trackingCopy: {
    flex: 1,
    paddingBottom: Spacing[3],
  },
  trackingTitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  trackingTitleActive: {
    color: Colors.textPrimary,
    fontWeight: '900',
  },
  trackingNote: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 4,
  },
  addressTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  addressText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: 4,
  },
  refundHint: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    marginBottom: Spacing[3],
  },
  refundButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing[3],
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  refundButtonText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  refundHistory: {
    marginTop: Spacing[2],
    gap: Spacing[2],
  },
  refundHistoryTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  refundHistoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
  },
  refundHistoryRef: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  refundHistoryAmount: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 2,
  },
  refundLink: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    marginTop: Spacing[2],
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    padding: Spacing[4],
    paddingBottom: Spacing[6],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
    gap: Spacing[2],
  },
  primaryButton: {
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  secondaryButton: {
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
});
