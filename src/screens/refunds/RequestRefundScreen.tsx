import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { paymentService } from '@/services/paymentService';
import { refundService } from '@/services/refundService';
import { REFUND_REASONS } from '@/types/refund';
import { prepareImageForUpload } from '@/utils/mediaUpload';
import type { OrderDetail } from '@/types/payment.types';

type RefundReasonValue = (typeof REFUND_REASONS)[number]['value'];

const formatPrice = (value: number) =>
  `Rs ${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function RequestRefundScreen({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState<RefundReasonValue>(REFUND_REASONS[0].value);
  const [description, setDescription] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [images, setImages] = useState<Array<{ uri: string; base64: string; mimeType: string }>>([]);
  const [eligibilityReason, setEligibilityReason] = useState<string | null>(null);

  React.useEffect(() => {
    (async () => {
      try {
        const [orderData, eligibility] = await Promise.all([
          paymentService.getOrder(orderId),
          refundService.getOrderEligibility(orderId),
        ]);
        setOrder(orderData);
        if (!eligibility.eligible) {
          setEligibilityReason(eligibility.reason ?? 'Refund not available.');
        } else {
          setSelectedItems(orderData.order_items.map((item) => item.id));
        }
      } catch (err: any) {
        setEligibilityReason(err?.message ?? 'Unable to load order.');
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId]);

  const refundAmount = useMemo(() => {
    if (!order) return 0;
    if (!selectedItems.length) return Number(order.total_amount);
    return order.order_items
      .filter((item) => selectedItems.includes(item.id))
      .reduce((sum, item) => sum + Number(item.total_price ?? item.unit_price * item.quantity), 0);
  }, [order, selectedItems]);

  const toggleItem = (itemId: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 4,
    });
    if (result.canceled) return;

    const prepared = await Promise.all(
      result.assets.slice(0, 4).map(async (asset) => {
        const upload = await prepareImageForUpload(asset.uri, { maxDimension: 1200, quality: 0.7 });
        return { uri: upload.uri, base64: upload.base64, mimeType: upload.mimeType };
      })
    );
    setImages((prev) => [...prev, ...prepared].slice(0, 4));
  };

  const submit = async () => {
    if (!description.trim()) {
      Alert.alert('Description required', 'Please describe the issue.');
      return;
    }
    if (!selectedItems.length) {
      Alert.alert('Select items', 'Choose at least one item to refund.');
      return;
    }

    setSubmitting(true);
    try {
      const refund = await refundService.requestRefund({
        orderId,
        reason: REFUND_REASONS.find((r) => r.value === reason)?.label ?? reason,
        description: description.trim(),
        refundType: reason,
        orderItemIds: selectedItems.length < (order?.order_items.length ?? 0) ? selectedItems : [],
        images: images.map((img) => ({ base64: img.base64, mimeType: img.mimeType })),
      });
      router.replace({ pathname: '/refunds/[id]', params: { id: refund.id } });
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Unable to submit refund.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  if (eligibilityReason || !order) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>{eligibilityReason ?? 'Order not found.'}</Text>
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
        <Text style={styles.title}>Request Refund</Text>
        <Text style={styles.sub}>Order {order.order_number}</Text>

        <View style={styles.card}>
          <Text style={styles.section}>Reason</Text>
          {REFUND_REASONS.map((item) => (
            <Pressable key={item.value} style={styles.reasonRow} onPress={() => setReason(item.value)}>
              <View style={[styles.radio, reason === item.value && styles.radioOn]} />
              <Text style={styles.reasonText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Select products</Text>
          {order.order_items.map((item) => {
            const selected = selectedItems.includes(item.id);
            return (
              <Pressable key={item.id} style={styles.itemRow} onPress={() => toggleItem(item.id)}>
                <View style={[styles.checkbox, selected && styles.checkboxOn]} />
                <View style={styles.itemCopy}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemMeta}>Qty {item.quantity}</Text>
                </View>
                <Text style={styles.itemPrice}>{formatPrice(item.total_price)}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Description</Text>
          <TextInput
            style={styles.input}
            multiline
            placeholder="Describe what went wrong…"
            value={description}
            onChangeText={setDescription}
            placeholderTextColor={Colors.textTertiary}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Photos (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {images.map((img) => (
              <Image key={img.uri} source={{ uri: img.uri }} style={styles.thumb} />
            ))}
            {images.length < 4 ? (
              <Pressable style={styles.addPhoto} onPress={pickImages}>
                <Text style={styles.addPhotoText}>+ Add</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Refund amount</Text>
          <Text style={styles.summaryAmount}>{formatPrice(refundAmount)}</Text>
        </View>

        <Pressable style={styles.submit} onPress={submit} disabled={submitting}>
          <Text style={styles.submitText}>{submitting ? 'Submitting…' : 'Submit refund request'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { padding: Spacing[6], gap: Spacing[6], paddingBottom: Spacing[12] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[8], backgroundColor: Colors.gray50 },
  back: { color: Colors.primary, fontWeight: '600' },
  title: { fontSize: FontSize['2xl'], fontWeight: '800', color: Colors.textPrimary },
  sub: { color: Colors.textSecondary, marginBottom: Spacing[2] },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing[6], borderWidth: 1, borderColor: Colors.border },
  section: { fontSize: FontSize.md, fontWeight: '700', marginBottom: Spacing[4], color: Colors.textPrimary },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], paddingVertical: Spacing[2] },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: Colors.border },
  radioOn: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  reasonText: { fontSize: FontSize.md, color: Colors.textPrimary },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], paddingVertical: Spacing[2] },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 2, borderColor: Colors.border },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  itemCopy: { flex: 1 },
  itemName: { fontSize: FontSize.md, color: Colors.textPrimary },
  itemMeta: { fontSize: FontSize.xs, color: Colors.textSecondary },
  itemPrice: { fontWeight: '700', color: Colors.textPrimary },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing[4],
    textAlignVertical: 'top',
    color: Colors.textPrimary,
  },
  thumb: { width: 72, height: 72, borderRadius: Radius.md, marginRight: Spacing[2] },
  addPhoto: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: { color: Colors.primary, fontWeight: '600' },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  summaryAmount: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.primary },
  submit: { backgroundColor: Colors.primary, borderRadius: Radius.md, padding: Spacing[6], alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '800', fontSize: FontSize.md },
  error: { color: Colors.error, textAlign: 'center' },
  link: { color: Colors.primary, marginTop: Spacing[4] },
});
