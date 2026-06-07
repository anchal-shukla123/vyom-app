import React, { memo, useEffect, useState } from 'react';
import {
  Dimensions,
  GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { showToast } from '@/components/common/Toast';
import { productService } from '@/services/productService';
import { useAppTheme } from '@/store/themeStore';
import { Product } from '@/types/product.types';
import { invalidateProducts, invalidateWishlist } from '@/utils/invalidateQueries';
import WishlistCollectionPicker from './WishlistCollectionPicker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - Spacing[5] * 2 - Spacing[3]) / 2;

const formatPrice = (price: number) =>
  `Rs ${Number(price ?? 0).toLocaleString('en-IN')}`;

const HeartIcon = ({ color, filled = false }: { color: string; filled?: boolean }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24">
    <Path
      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SparkIcon = ({ color }: { color: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24">
    <Path
      d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"
      fill={color}
    />
  </Svg>
);

interface Props {
  product: Product;
  onPress: (product: Product) => void;
  compact?: boolean;
}

function ProductCard({ product, onPress, compact = false }: Props) {
  const appTheme = useAppTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const [wishlisted, setWishlisted] = useState(Boolean(product.is_wishlisted));
  const [savingWishlist, setSavingWishlist] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const imageUri = !imageFailed ? product.images?.[0] : null;
  const theme = {
    accent: appTheme.colors.primary,
    soft: appTheme.colors.primarySoft,
    wash: appTheme.isDark ? '#121923' : '#FFF8FA',
    ink: appTheme.isDark ? '#FFD9E0' : Colors.primaryDark,
    border: appTheme.isDark ? '#313949' : '#FFE3E9',
    successSoft: appTheme.isDark ? 'rgba(34,160,107,0.18)' : Colors.successBg,
    warningSoft: appTheme.isDark ? 'rgba(217,119,6,0.18)' : Colors.warningBg,
  };
  const isAvailable = Boolean(product.in_stock && product.stock > 0);
  const rawDeliveryCharge = product.delivery_charge ?? product.delivery?.charge;
  const deliveryCharge = Number(rawDeliveryCharge);
  const deliveryLabel = Number.isFinite(deliveryCharge)
    ? deliveryCharge <= 0
      ? 'Free delivery'
      : `Delivery ${formatPrice(deliveryCharge)}`
    : null;

  useEffect(() => {
    setWishlisted(Boolean(product.is_wishlisted));
  }, [product.id, product.is_wishlisted]);

  const handleWishlistPress = async (event: GestureResponderEvent) => {
    event.stopPropagation();
    if (savingWishlist) return;

    if (!wishlisted) {
      setPickerVisible(true);
      return;
    }

    setWishlisted(false);
    setSavingWishlist(true);

    try {
      await productService.removeFromWishlist(product.id);
      invalidateWishlist();
      invalidateProducts(product.id);
      showToast('Removed from wishlist');
    } catch (error: any) {
      setWishlisted(true);
      showToast(error?.message || 'Wishlist update failed', 'error');
    } finally {
      setSavingWishlist(false);
    }
  };

  return (
    <>
    <Pressable
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        {
          backgroundColor: appTheme.colors.raised,
          borderColor: theme.border,
          shadowColor: appTheme.isDark ? '#000000' : Colors.primary,
        },
        pressed && styles.cardPressed,
      ]}
      onPress={() => onPress(product)}
    >
      <View style={[styles.accentRail, { backgroundColor: theme.accent }]} />

      <View style={[
        styles.imageWrap,
        compact && styles.compactImageWrap,
        { backgroundColor: theme.wash },
      ]}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFillObject}>
          <Circle cx="78%" cy="16%" r={compact ? 40 : 58} fill={theme.soft} />
          <Circle cx="16%" cy="84%" r={compact ? 34 : 52} fill={appTheme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.86)'} />
        </Svg>

        {imageUri ? (
          <CachedImage
            source={{ uri: imageUri }}
            style={styles.image}
            contentFit="contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.placeholder, { backgroundColor: appTheme.colors.input }]}>
            <Text style={[styles.placeholderText, { color: theme.accent }]}>Vyom</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            { backgroundColor: appTheme.isDark ? 'rgba(23,32,44,0.94)' : 'rgba(255,255,255,0.92)', borderColor: appTheme.colors.border },
            wishlisted && styles.saveButtonActive,
            wishlisted && { backgroundColor: theme.soft, borderColor: theme.accent },
            (pressed || savingWishlist) && styles.saveButtonPressed,
          ]}
          onPress={handleWishlistPress}
          disabled={savingWishlist}
          hitSlop={8}
        >
          <HeartIcon color={theme.accent} filled={wishlisted} />
        </Pressable>

        {!compact && product.category ? (
          <View style={[styles.categoryBadge, { backgroundColor: theme.soft }]}>
            <SparkIcon color={theme.accent} />
            <Text style={[styles.categoryText, { color: theme.ink }]} numberOfLines={1}>{product.category}</Text>
          </View>
        ) : null}
        {!compact && (product.rating_avg ?? 0) > 0 ? (
          <View style={[styles.ratingBadge, { backgroundColor: appTheme.colors.raised, borderColor: appTheme.colors.border }]}>
            <Text style={[styles.ratingText, { color: theme.accent }]}>{Number(product.rating_avg).toFixed(1)} *</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, compact && styles.compactName, { color: appTheme.colors.text }]} numberOfLines={2}>{product.name}</Text>
        {deliveryLabel ? (
          <Text style={[styles.deliveryCharge, { color: appTheme.colors.muted }]} numberOfLines={1}>{deliveryLabel}</Text>
        ) : null}
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: appTheme.colors.text }]}>{formatPrice(product.price)}</Text>
          <View style={[
            styles.stockPill,
            { backgroundColor: theme.successSoft },
            !isAvailable && styles.stockPillMuted,
            !isAvailable && { backgroundColor: theme.warningSoft },
          ]}>
            <View style={[
              styles.stockDot,
              !isAvailable && styles.stockDotMuted,
            ]} />
            <Text style={[
              styles.stock,
              !isAvailable && styles.stockMuted,
            ]}>
              {isAvailable ? 'In stock' : 'Out of stock'}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
    <WishlistCollectionPicker
      visible={pickerVisible}
      productId={product.id}
      productName={product.name}
      onClose={() => setPickerVisible(false)}
      onSaved={() => {
        setWishlisted(true);
        invalidateWishlist();
        invalidateProducts(product.id);
      }}
    />
    </>
  );
}

export default memo(ProductCard);

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing[3],
    borderWidth: 1,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    elevation: 3,
  },
  compactCard: {
    width: 148,
    marginBottom: 0,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  imageWrap: {
    height: CARD_WIDTH * 1.02,
    position: 'relative',
    overflow: 'hidden',
  },
  compactImageWrap: {
    height: 132,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  accentRail: {
    height: 3,
    width: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  categoryBadge: {
    position: 'absolute',
    left: Spacing[2],
    top: Spacing[2],
    maxWidth: '72%',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  categoryText: {
    fontSize: FontSize.xs,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  saveButton: {
    position: 'absolute',
    top: Spacing[2],
    right: Spacing[2],
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  saveButtonActive: {
  },
  saveButtonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.94 }],
  },
  ratingBadge: {
    position: 'absolute',
    left: Spacing[2],
    bottom: Spacing[2],
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ratingText: {
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  info: {
    padding: Spacing[3],
    gap: 10,
  },
  name: {
    fontSize: FontSize.base,
    fontWeight: '800',
    lineHeight: 20,
    minHeight: 36,
  },
  compactName: {
    minHeight: 0,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[2],
  },
  price: {
    fontSize: FontSize.base,
    fontWeight: '900',
    flexShrink: 1,
  },
  deliveryCharge: {
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
  stock: {
    color: Colors.success,
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
  stockMuted: {
    color: Colors.warning,
  },
  stockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing[2],
    paddingVertical: 5,
    borderRadius: Radius.full,
    maxWidth: '54%',
  },
  stockPillMuted: {
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  stockDotMuted: {
    backgroundColor: Colors.warning,
  },
});
