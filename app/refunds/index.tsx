import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { RefundStatusBadge } from '@/components/refunds/RefundTimeline';
import { useRefunds } from '@/hooks/useRefunds';

const formatPrice = (value: number) =>
  `Rs ${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function RefundsListScreen() {
  const { refunds, loading, error, reload } = useRefunds();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Back</Text>
        </Pressable>
        <Text style={styles.title}>My Refunds</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retry} onPress={reload}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={refunds}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No refund requests yet</Text>
              <Text style={styles.emptySub}>Refund requests for your orders will appear here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push({ pathname: '/refunds/[id]', params: { id: item.id } })}
            >
              <View style={styles.cardTop}>
                <Text style={styles.ref}>{item.refundReference ?? item.id.slice(0, 8)}</Text>
                <RefundStatusBadge status={item.refundStatus} />
              </View>
              <Text style={styles.order}>Order {item.orderNumber ?? item.orderId.slice(0, 8)}</Text>
              <Text style={styles.reason}>{item.reason}</Text>
              <View style={styles.cardBottom}>
                <Text style={styles.amount}>{formatPrice(item.requestedAmount)}</Text>
                <Text style={styles.date}>
                  {new Date(item.createdAt).toLocaleDateString('en-IN')}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  header: { padding: Spacing[6], gap: Spacing[2] },
  back: { color: Colors.primary, fontSize: FontSize.md, fontWeight: '600' },
  title: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[8] },
  error: { color: Colors.error, textAlign: 'center' },
  retry: { marginTop: Spacing[4], backgroundColor: Colors.primary, paddingHorizontal: Spacing[6], paddingVertical: Spacing[2], borderRadius: Radius.md },
  retryText: { color: '#fff', fontWeight: '700' },
  list: { padding: Spacing[6], gap: Spacing[4] },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing[1], textAlign: 'center' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing[6],
    marginBottom: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textPrimary },
  order: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing[1] },
  reason: { fontSize: FontSize.md, color: Colors.textPrimary, marginTop: Spacing[2] },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing[4] },
  amount: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
  date: { fontSize: FontSize.xs, color: Colors.textTertiary },
});
