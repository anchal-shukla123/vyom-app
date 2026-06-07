import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, FontSize, Radius, Spacing } from "@/constants";
import type { DetailedOrder } from "@/types/orderWishlist.types";
import { showToast } from "@/components/common/Toast";
import { router } from "expo-router";
import { useAppTheme } from "@/store/themeStore";
import { OrderFilter, useOrders } from "@/hooks/useOrders";

const FILTERS = ["All", "Active", "Delivered", "Cancelled"] as const;

function AnimatedRow({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(12)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        delay: Math.min(index * 45, 240),
        useNativeDriver: true,
      }),
      Animated.timing(shift, {
        toValue: 0,
        duration: 280,
        delay: Math.min(index * 45, 240),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, shift]);
  return (
    <Animated.View style={{ opacity, transform: [{ translateY: shift }] }}>
      {children}
    </Animated.View>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const appTheme = useAppTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [activeOrder, setActiveOrder] = useState<DetailedOrder | null>(null);
  const [rating, setRating] = useState("5");
  const [review, setReview] = useState("");
  const filterKey: OrderFilter = filter === "All" ? undefined : filter.toLowerCase() as OrderFilter;
  const { orders, loading, refreshing: backgroundRefreshing, error, refetch, cancelOrder, reorder, rateOrder } = useOrders(filterKey);

  const onCancel = async (orderId: string) => {
    try {
      await cancelOrder(orderId);
      showToast("Order cancelled");
    } catch (e: any) {
      showToast(e.message || "Cancel failed", "error");
    }
  };

  const onReorder = async (orderId: string) => {
    try {
      await reorder(orderId);
      showToast("Reordered successfully");
    } catch (e: any) {
      showToast(e.message || "Reorder failed", "error");
    }
  };

  const handleBack = useCallback(() => {
    router.replace("/(tabs)/settings");
  }, []);

  const onSubmitRating = async () => {
    if (!activeOrder) return;
    const score = Number(rating);
    const productId = activeOrder.order_items?.[0]?.product_id ?? undefined;
    try {
      await rateOrder(activeOrder.id, {
        rating: score,
        review,
        productId: productId ?? undefined,
      });
      showToast("Review submitted");
      setActiveOrder(null);
      setReview("");
    } catch (e: any) {
      showToast(e.message || "Review failed", "error");
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: appTheme.colors.background }]}>
      <View style={[styles.hero, { paddingTop: insets.top + 10, backgroundColor: appTheme.isDark ? appTheme.colors.surface : Colors.primary, borderBottomColor: appTheme.colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Text style={[styles.backArrow, { color: Colors.white }]}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Orders</Text>
      </View>
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
              filter === f && styles.chipActive,
              pressed && styles.chipPressed,
            ]}
          >
            <Text
              style={[styles.chipText, { color: appTheme.colors.muted }, filter === f && styles.chipTextActive]}
            >
              {f}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refetch();
              setRefreshing(false);
            }}
            tintColor={Colors.primary}
            progressBackgroundColor={appTheme.colors.surface}
          />
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: appTheme.colors.text }]}>{error ? 'Unable to refresh orders' : 'No orders yet'}</Text>
              <Text style={[styles.empty, { color: appTheme.colors.muted }]}>
                {error || 'Your upcoming orders will appear here.'}
              </Text>
            </View>
          ) : null
        }
        ListHeaderComponent={backgroundRefreshing && orders.length ? (
          <Text style={[styles.refreshingText, { color: appTheme.colors.muted }]}>Refreshing...</Text>
        ) : null}
        renderItem={({ item, index }) => (
          <AnimatedRow index={index}>
            <Pressable
              onPress={() => router.push({
                pathname: '/order-confirmed',
                params: { orderId: item.id },
              })}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
                pressed && styles.cardPressed,
              ]}
            >
              <Text style={[styles.orderNo, { color: appTheme.colors.text }]}>{item.order_number}</Text>
              <Text style={[styles.meta, { color: appTheme.colors.muted }]}>
                {item.status.toUpperCase()} - Final Rs{" "}
                {Number(item.final_amount ?? item.total_amount).toFixed(0)}
              </Text>
              {item.coupon_code ? (
                <Text style={[styles.savings, { color: Colors.success }]}>
                  {item.coupon_code} saved Rs {Number(item.discount_amount ?? 0).toFixed(0)}
                </Text>
              ) : null}
              <Text style={[styles.meta, { color: appTheme.colors.muted }]}>
                {new Date(item.created_at).toLocaleDateString("en-IN")}
              </Text>
              <Text style={[styles.itemName, { color: appTheme.colors.text }]}>
                {item.order_items?.[0]?.name ?? "Order item"}
              </Text>
              <View style={styles.row}>
                {item.status === "delivered" && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.btn,
                      pressed && styles.btnPressed,
                    ]}
                    onPress={() => setActiveOrder(item)}
                  >
                    <Text style={styles.btnText}>Rate</Text>
                  </Pressable>
                )}
                {(item.status === "placed" || item.status === "confirmed") && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.btn,
                      pressed && styles.btnPressed,
                    ]}
                    onPress={() => onCancel(item.id)}
                  >
                    <Text style={styles.btnText}>Cancel</Text>
                  </Pressable>
                )}
                {item.status === "cancelled" && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.btn,
                      pressed && styles.btnPressed,
                    ]}
                    onPress={() => onReorder(item.id)}
                  >
                    <Text style={styles.btnText}>Reorder</Text>
                  </Pressable>
                )}
              </View>
            </Pressable>
          </AnimatedRow>
        )}
      />

      {activeOrder && (
        <View style={[styles.modal, { backgroundColor: appTheme.colors.surface }]}>
          <Text style={[styles.modalTitle, { color: appTheme.colors.text }]}>Rate {activeOrder.order_number}</Text>
          <TextInput
            value={rating}
            onChangeText={setRating}
            keyboardType="number-pad"
            style={[styles.input, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border, color: appTheme.colors.text }]}
            placeholder="Rating 1-5"
            placeholderTextColor={appTheme.colors.subtle}
          />
          <TextInput
            value={review}
            onChangeText={setReview}
            style={[styles.input, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border, color: appTheme.colors.text }]}
            placeholder="Review (optional)"
            placeholderTextColor={appTheme.colors.subtle}
          />
          <View style={styles.row}>
            <TouchableOpacity style={styles.btn} onPress={onSubmitRating}>
              <Text style={styles.btnText}>Submit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btn}
              onPress={() => setActiveOrder(null)}
            >
              <Text style={styles.btnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.gray50 },
  hero: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  backBtn: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  backArrow: {
    fontSize: 30, color: Colors.inkMid,
    lineHeight: 36, marginTop: -2,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: Colors.white,
    marginLeft: Spacing[2],
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipPressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  chipText: { color: Colors.textSecondary, fontWeight: "700" },
  chipTextActive: { color: Colors.white },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.gray100,
  },
  cardPressed: { transform: [{ scale: 0.992 }], opacity: 0.95 },
  orderNo: { color: Colors.textPrimary, fontWeight: "800" },
  meta: { color: Colors.textSecondary, marginTop: 2 },
  savings: { marginTop: 4, fontWeight: "800" },
  itemName: { color: Colors.textPrimary, marginTop: 8, fontWeight: "600" },
  row: { flexDirection: "row", gap: 8, marginTop: 10 },
  btn: {
    backgroundColor: Colors.primaryBg,
    borderColor: Colors.primaryBorder,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  btnPressed: { transform: [{ scale: 0.96 }], opacity: 0.88 },
  btnText: { color: Colors.primary, fontWeight: "700" },
  emptyWrap: { alignItems: "center", marginTop: 44, paddingHorizontal: 24 },
  emptyTitle: {
    color: Colors.textPrimary,
    fontWeight: "900",
    fontSize: FontSize.base,
  },
  empty: {
    textAlign: "center",
    color: Colors.textSecondary,
    marginTop: 6,
    fontWeight: "700",
  },
  refreshingText: {
    textAlign: 'center',
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginBottom: Spacing[2],
  },
  modal: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 12,
    gap: Spacing[2],
  },
  modalTitle: { fontWeight: "800", color: Colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    color: Colors.textPrimary,
  },
});
