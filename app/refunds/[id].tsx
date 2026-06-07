import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { RefundStatusBadge, RefundTimeline } from '@/components/refunds/RefundTimeline';
import { useRefund } from '@/hooks/useRefunds';
import { refundService } from '@/services/refundService';

const formatPrice = (value: number) =>
  `Rs ${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function RefundDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refund, loading, error, reload } = useRefund(id ?? '');
  const [cancelling, setCancelling] = useState(false);

  const canCancel =
    refund && ['REQUESTED', 'UNDER_REVIEW'].includes(refund.refundStatus);

  const handleCancel = () => {
    if (!refund) return;
    Alert.alert('Cancel refund?', 'This will withdraw your refund request.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await refundService.cancelRefund(refund.id);
            await reload();
          } catch (err: any) {
            Alert.alert('Error', err?.message ?? 'Unable to cancel.');
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  if (error || !refund) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>{error ?? 'Refund not found.'}</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Back</Text>
        </Pressable>

        <View style={styles.hero}>
          <Text style={styles.kicker}>Refund</Text>
          <Text style={styles.title}>{refund.refundReference ?? refund.id.slice(0, 8)}</Text>
          <RefundStatusBadge status={refund.refundStatus} />
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Details</Text>
          <Row label="Order" value={refund.orderNumber ?? refund.orderId} />
          <Row label="Reason" value={refund.reason} />
          <Row label="Amount" value={formatPrice(refund.approvedAmount ?? refund.requestedAmount)} />
          {refund.description ? <Row label="Description" value={refund.description} /> : null}
          {refund.rejectionReason ? <Row label="Rejection" value={refund.rejectionReason} /> : null}
          {refund.adminNote ? <Row label="Admin note" value={refund.adminNote} /> : null}
        </View>

        {refund.images?.length ? (
          <View style={styles.card}>
            <Text style={styles.section}>Photos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.images}>
              {refund.images.map((uri) => (
                <Image key={uri} source={{ uri }} style={styles.image} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.section}>Timeline</Text>
          <RefundTimeline timeline={refund.timeline} currentStatus={refund.refundStatus} />
        </View>

        {canCancel ? (
          <Pressable style={styles.cancelBtn} onPress={handleCancel} disabled={cancelling}>
            <Text style={styles.cancelText}>{cancelling ? 'Cancelling…' : 'Cancel request'}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={rowStyles.value}>{value}</Text>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: { paddingVertical: Spacing[2], borderBottomWidth: 1, borderBottomColor: Colors.border },
  label: { fontSize: FontSize.xs, color: Colors.textTertiary, textTransform: 'uppercase' },
  value: { fontSize: FontSize.md, color: Colors.textPrimary, marginTop: 2 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { padding: Spacing[6], gap: Spacing[6], paddingBottom: Spacing[12] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.gray50 },
  back: { color: Colors.primary, fontWeight: '600', marginBottom: Spacing[4] },
  hero: { gap: Spacing[2] },
  kicker: { fontSize: FontSize.sm, color: Colors.textSecondary },
  title: { fontSize: FontSize['2xl'], fontWeight: '800', color: Colors.textPrimary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing[6],
    borderWidth: 1,
    borderColor: Colors.border,
  },
  section: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[4] },
  images: { flexDirection: 'row' },
  image: { width: 96, height: 96, borderRadius: Radius.md, marginRight: Spacing[2] },
  cancelBtn: {
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.md,
    padding: Spacing[4],
    alignItems: 'center',
  },
  cancelText: { color: Colors.error, fontWeight: '700' },
  error: { color: Colors.error },
  link: { color: Colors.primary, marginTop: Spacing[4] },
});
