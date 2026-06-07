import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore, useUser } from '@/store/authStore';
import { Colors, FontSize, Spacing } from '@/constants';
import { accountService } from '@/services/accountService';
import type { AccountCouponStats } from '@/types/account.types';

const formatPrice = (value: number | string | null | undefined) =>
  `Rs ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function ProfileScreen() {
  const user = useUser();
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [couponStats, setCouponStats] = useState<AccountCouponStats | null>(null);
  const [loadingSavings, setLoadingSavings] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      refreshUser();
      setLoadingSavings(true);
      accountService.getDashboard()
        .then(({ dashboard }) => setCouponStats(dashboard.shopping.coupons))
        .catch(() => setCouponStats(null))
        .finally(() => setLoadingSavings(false));
    }, [refreshUser])
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.white }}>
      <ScrollView contentContainerStyle={styles.c}>
        <View style={styles.headerCard}>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.sub}>{user?.email || user?.mobile}</Text>
          <Text style={styles.role}>{user?.role}</Text>
        </View>

        <View style={styles.savingsCard}>
          <Text style={styles.sectionTitle}>Coupon Savings</Text>
          {loadingSavings ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <>
              <View style={styles.statsGrid}>
                <Stat label="Savings Earned" value={formatPrice(couponStats?.savingsEarned)} />
                <Stat label="Coupons Used" value={String(couponStats?.couponsUsed ?? 0)} />
                <Stat label="Total Discount" value={formatPrice(couponStats?.totalDiscountReceived)} />
              </View>

              <Text style={styles.historyTitle}>Coupon History</Text>
              {couponStats?.history?.length ? couponStats.history.slice(0, 5).map((coupon) => (
                <View key={coupon.id} style={styles.historyRow}>
                  <View style={styles.historyCopy}>
                    <Text style={styles.historyCode}>{coupon.code}</Text>
                    <Text style={styles.historyMeta}>
                      {coupon.orderNumber || coupon.title || new Date(coupon.createdAt).toLocaleDateString('en-IN')}
                    </Text>
                  </View>
                  <Text style={styles.historyAmount}>{formatPrice(coupon.discountAmount)}</Text>
                </View>
              )) : (
                <Text style={styles.emptyText}>Applied coupons will appear here after checkout.</Text>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  c:    { padding: Spacing[5], gap: Spacing[4] },
  headerCard: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.gray100,
    backgroundColor: Colors.white,
    padding: Spacing[5],
  },
  title:{ fontSize: FontSize['2xl'], fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing[4] },
  name: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.primary },
  sub:  { fontSize: FontSize.base, color: Colors.textSecondary, marginTop: Spacing[2] },
  role: { fontSize: FontSize.sm, color: Colors.textTertiary, marginTop: Spacing[1], textTransform: 'capitalize' },
  savingsCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.gray100,
    backgroundColor: Colors.white,
    padding: Spacing[4],
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    marginBottom: Spacing[3],
  },
  statsGrid: {
    gap: Spacing[2],
  },
  statBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.successBorder,
    backgroundColor: Colors.successBg,
    padding: Spacing[3],
  },
  statValue: {
    color: Colors.success,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginTop: 2,
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    marginTop: Spacing[4],
    marginBottom: Spacing[2],
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
    paddingVertical: Spacing[3],
    gap: Spacing[3],
  },
  historyCopy: {
    flex: 1,
  },
  historyCode: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  historyMeta: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 2,
  },
  historyAmount: {
    color: Colors.success,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
});
