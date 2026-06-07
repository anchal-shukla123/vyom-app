import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { showToast } from '@/components/common/Toast';
import { cartService } from '@/services/cartService';
import type { CartDto, CartItemDto } from '@/types/cart.types';
import type { CheckoutItemInput } from '@/types/payment.types';
import { invalidateCart } from '@/utils/invalidateQueries';

const EMPTY_CART: CartDto = { items: [], subtotal: 0, itemCount: 0 };

const formatPrice = (value: number | string | null | undefined) =>
  `Rs ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const [cart, setCart] = useState<CartDto>(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const nextCart = await cartService.getCart();
      setCart(nextCart);
    } catch (e: any) {
      showToast(e.message || 'Failed to load cart', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateQuantity = async (item: CartItemDto, nextQuantity: number) => {
    if (nextQuantity < 1 || updatingProductId) return;
    if (nextQuantity > item.availableQuantity) {
      showToast(`Only ${item.availableQuantity} available`, 'error');
      return;
    }

    const previousCart = cart;
    setUpdatingProductId(item.productId);
    setCart((current) => ({
      ...current,
      items: current.items.map((cartItem) => (
        cartItem.productId === item.productId
          ? {
            ...cartItem,
            quantity: nextQuantity,
            lineTotal: Number((cartItem.product.price * nextQuantity).toFixed(2)),
          }
          : cartItem
      )),
    }));

    try {
      setCart(await cartService.updateItem(item.productId, nextQuantity));
      invalidateCart();
    } catch (e: any) {
      setCart(previousCart);
      showToast(e.message || 'Update failed', 'error');
    } finally {
      setUpdatingProductId(null);
    }
  };

  const removeItem = async (item: CartItemDto) => {
    const previousCart = cart;
    setUpdatingProductId(item.productId);
    setCart((current) => ({
      ...current,
      items: current.items.filter((cartItem) => cartItem.productId !== item.productId),
    }));

    try {
      setCart(await cartService.removeItem(item.productId));
      invalidateCart();
      showToast('Removed from cart');
    } catch (e: any) {
      setCart(previousCart);
      showToast(e.message || 'Remove failed', 'error');
    } finally {
      setUpdatingProductId(null);
    }
  };

  const checkout = () => {
    const checkoutItems: CheckoutItemInput[] = cart.items
      .filter((item) => item.available && item.quantity > 0)
      .map((item) => ({ productId: item.productId, quantity: item.quantity }));

    if (!checkoutItems.length) {
      showToast('Add an available product before checkout', 'error');
      return;
    }

    router.push({
      pathname: '/checkout',
      params: { items: JSON.stringify(checkoutItems) },
    });
  };

  const renderItem = ({ item }: { item: CartItemDto }) => {
    const updating = updatingProductId === item.productId;

    return (
      <Pressable
        style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/product/[productId]', params: { productId: item.productId } })}
      >
        <View style={styles.imageWrap}>
          {item.product.imageUrl ? (
            <CachedImage source={{ uri: item.product.imageUrl }} style={styles.itemImage} contentFit="contain" />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>Vyom</Text>
            </View>
          )}
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={2}>{item.product.name}</Text>
          <Text style={styles.sellerName} numberOfLines={1}>{item.product.sellerName}</Text>
          <Text style={styles.price}>{formatPrice(item.product.price)}</Text>
          <Text style={[styles.stockText, !item.available && styles.stockTextMuted]}>
            {item.available ? `${item.availableQuantity} available` : 'Out of stock'}
          </Text>
          <View style={styles.actionsRow}>
            <View style={styles.stepper}>
              <Pressable
                style={[styles.stepperButton, (item.quantity <= 1 || updating) && styles.stepperDisabled]}
                onPress={() => updateQuantity(item, item.quantity - 1)}
                disabled={item.quantity <= 1 || updating}
              >
                <Text style={styles.stepperText}>-</Text>
              </Pressable>
              <Text style={styles.quantity}>{item.quantity}</Text>
              <Pressable
                style={[styles.stepperButton, (!item.available || updating) && styles.stepperDisabled]}
                onPress={() => updateQuantity(item, item.quantity + 1)}
                disabled={!item.available || updating}
              >
                <Text style={styles.stepperText}>+</Text>
              </Pressable>
            </View>
            <Pressable style={styles.removeBtn} onPress={() => removeItem(item)} disabled={updating}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  const availableItems = cart.items.filter((item) => item.available);
  const subtotal = availableItems.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <View style={styles.screen}>
      <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backArrow}>{'<'}</Text>
        </TouchableOpacity>
        <View style={styles.heroCopy}>
          <Text style={styles.title} numberOfLines={1}>Cart</Text>
          <Text style={styles.subtitle}>{cart.itemCount} items saved for checkout</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.empty}>Loading cart</Text>
        </View>
      ) : (
        <FlatList
          data={cart.items}
          keyExtractor={(item) => item.productId}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          contentContainerStyle={[
            styles.listContent,
            cart.items.length ? { paddingBottom: 148 + insets.bottom } : styles.emptyListContent,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>Your cart is empty</Text>
              <Text style={styles.empty}>Add products you like, then checkout from here.</Text>
              <Pressable style={styles.shopBtn} onPress={() => router.replace('/(tabs)')}>
                <Text style={styles.shopBtnText}>Browse products</Text>
              </Pressable>
            </View>
          }
          renderItem={renderItem}
        />
      )}

      {cart.items.length ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <View>
            <Text style={styles.footerLabel}>Subtotal</Text>
            <Text style={styles.footerTotal}>{formatPrice(subtotal)}</Text>
          </View>
          <Pressable style={styles.checkoutBtn} onPress={checkout}>
            <Text style={styles.checkoutText}>Checkout</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.gray50 },
  hero: {
    minHeight: 78,
    paddingHorizontal: Spacing[3],
    paddingBottom: Spacing[3],
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: Colors.white,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  heroCopy: {
    flex: 1,
    marginLeft: Spacing[2],
  },
  title: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginTop: 2,
  },
  listContent: {
    padding: Spacing[4],
    gap: Spacing[3],
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  itemCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.gray200,
    flexDirection: 'row',
    padding: Spacing[3],
    gap: Spacing[3],
    ...Shadow.sm,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  imageWrap: {
    width: 96,
    height: 112,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryBg,
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  itemName: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    lineHeight: 21,
  },
  sellerName: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
  price: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  stockText: {
    color: Colors.green,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  stockTextMuted: {
    color: Colors.error,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  stepper: {
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primaryBg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperButton: {
    width: 34,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDisabled: {
    opacity: 0.45,
  },
  stepperText: {
    color: Colors.primary,
    fontSize: FontSize.lg,
    lineHeight: 20,
    fontWeight: '900',
  },
  quantity: {
    minWidth: 24,
    textAlign: 'center',
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  removeBtn: {
    minHeight: 34,
    justifyContent: 'center',
  },
  removeText: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[4],
  },
  footerLabel: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
  footerTotal: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  checkoutBtn: {
    flex: 1,
    maxWidth: 210,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  emptyWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  empty: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  shopBtn: {
    marginTop: Spacing[4],
    height: 42,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopBtnText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
});
