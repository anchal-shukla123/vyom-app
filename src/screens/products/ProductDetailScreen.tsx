import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import ProductCard from '@/components/products/ProductCard';
import WishlistCollectionPicker from '@/components/products/WishlistCollectionPicker';
import { showToast } from '@/components/common/Toast';
import { useBuyerLocation } from '@/hooks/useBuyerLocation';
import { cartService } from '@/services/cartService';
import { productService } from '@/services/productService';
import { Product, ProductReview } from '@/types/product.types';
import { invalidateCart, invalidateProducts, invalidateWishlist } from '@/utils/invalidateQueries';
import { isTryOnEligibleProduct } from '@/utils/tryOn';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const formatPrice = (price: number) =>
  `Rs ${Number(price ?? 0).toLocaleString('en-IN')}`;

const MiniIcon = ({ name }: { name: 'delivery' | 'shield' | 'seller' | 'spark' }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    {name === 'delivery' ? (
      <Path d="M4 7h10v9H4zM14 10h3l3 3v3h-6zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" fill={Colors.primary} />
    ) : null}
    {name === 'shield' ? (
      <Path d="M12 3l7 3v5c0 4.4-2.8 8.3-7 10-4.2-1.7-7-5.6-7-10V6l7-3Z" fill={Colors.primary} />
    ) : null}
    {name === 'seller' ? (
      <Path d="M5 9h14l-1-4H6L5 9Zm2 0v10h10V9H7Zm3 10v-5h4v5h-4Z" fill={Colors.primary} />
    ) : null}
    {name === 'spark' ? (
      <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" fill={Colors.primary} />
    ) : null}
  </Svg>
);

const CameraIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M7.5 7 9 5h6l1.5 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2.5Z"
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx={12} cy={13} r={3.2} fill="none" stroke={color} strokeWidth={2.2} />
  </Svg>
);

interface Props {
  productId: string;
}

export default function ProductDetailScreen({ productId }: Props) {
  const router = useRouter();
  const { location } = useBuyerLocation();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistPickerVisible, setWishlistPickerVisible] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    productService.getProduct(productId, {
      latitude: location?.latitude,
      longitude: location?.longitude,
    })
      .then((data) => {
        if (!alive) return;
        setProduct(data.product);
        setWishlisted(Boolean(data.product.is_wishlisted));
        setReviews(data.reviews ?? []);
        setSimilarProducts(data.similarProducts ?? []);
      })
      .catch((err) => {
        if (alive) setError(err.message ?? 'Product not found.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [location?.latitude, location?.longitude, productId]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.helperText}>Loading product</Text>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorTitle}>{error ?? 'Product not found.'}</Text>
        <Pressable style={styles.darkBtn} onPress={() => router.back()}>
          <Text style={styles.darkBtnText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const imageUri = product.images?.[activeImage];
  const highlights = Object.entries(product.highlights ?? {});
  const rating = Number(product.rating_avg ?? 0);
  const tryOnEnabled = product.try_on_enabled ?? isTryOnEligibleProduct(product);

  const handleWishlist = async () => {
    if (!product) return;
    if (!wishlisted) {
      setWishlistPickerVisible(true);
      return;
    }

    setWishlisted(false);
    try {
      await productService.removeFromWishlist(product.id);
      invalidateWishlist();
      invalidateProducts(product.id);
    } catch {
      setWishlisted(true);
    }
  };

  const handleShare = async () => {
    await Share.share({
      title: product.name,
      message: `${product.name} - ${formatPrice(product.price)}`,
    });
  };

  const handleCheckout = () => {
    router.push({
      pathname: '/checkout',
      params: { productId: product.id, quantity: '1' },
    });
  };

  const handleTryOn = () => {
    router.push({
      pathname: '/try-on/[productId]',
      params: { productId: product.id },
    });
  };

  const handleFindSimilar = () => {
    const sourceImage = product.images?.[activeImage] || product.images?.[0];
    if (!sourceImage) {
      showToast('Product image is unavailable', 'error');
      return;
    }

    router.push({
      pathname: '/visual-search',
      params: {
        excludeProductId: product.id,
        imageUri: sourceImage,
        title: 'Similar Products',
      },
    });
  };

  const handleAddToCart = async () => {
    if (!product || addingToCart) return;

    setAddingToCart(true);
    try {
      await cartService.addItem(product.id, 1);
      invalidateCart();
      showToast('Added to cart');
    } catch (err: any) {
      showToast(err?.message || 'Unable to add to cart', 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()}>
          <Text style={styles.iconText}>{'<'}</Text>
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>Product Detail</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFillObject}>
            <Circle cx="86%" cy="12%" r={82} fill={Colors.primaryBg} />
            <Circle cx="12%" cy="82%" r={74} fill="#FFFFFF" opacity={0.85} />
            <Circle cx="60%" cy="70%" r={120} fill="#FFF5F8" />
          </Svg>
          {imageUri ? (
            <CachedImage source={{ uri: imageUri }} style={styles.heroImage} contentFit="contain" />
          ) : (
            <View style={[styles.heroImage, styles.placeholder]}>
              <Text style={styles.placeholderText}>Vyom</Text>
            </View>
          )}
          <View style={styles.heroActions}>
            <Pressable style={styles.roundBtn} onPress={handleWishlist}>
              <Text style={[styles.roundBtnText, wishlisted && styles.wishlistActive]}>
                {wishlisted ? '♥' : '♡'}
              </Text>
            </Pressable>
            <Pressable style={styles.roundBtn} onPress={handleShare}>
              <Text style={styles.shareText}>↗</Text>
            </Pressable>
            {tryOnEnabled ? (
              <Pressable style={[styles.roundBtn, styles.tryOnRoundBtn]} onPress={handleTryOn}>
                <CameraIcon />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.heroLabel}>
            <MiniIcon name="spark" />
            <Text style={styles.heroLabelText}>Curated on Vyom</Text>
          </View>
        </View>

        {product.images.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbs}
          >
            {product.images.map((image, index) => (
              <Pressable key={`${image}_${index}`} onPress={() => setActiveImage(index)}>
                <CachedImage
                  source={{ uri: image }}
                  style={[styles.thumb, activeImage === index && styles.thumbActive]}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.card}>
          <View style={styles.categoryRow}>
            {product.category ? (
              <Text style={styles.category}>{product.category}</Text>
            ) : (
              <Text style={styles.category}>Product</Text>
            )}
            <View style={styles.vyomPick}>
              <Text style={styles.vyomPickText}>Vyom pick</Text>
            </View>
          </View>
          <Text style={styles.name}>{product.name}</Text>
          {product.company || product.brand ? (
            <Text style={styles.company}>By {product.company ?? product.brand}</Text>
          ) : null}

          {rating > 0 ? (
            <View style={styles.ratingRow}>
              <Text style={styles.ratingScore}>{rating.toFixed(1)} *</Text>
              <Text style={styles.ratingMeta}>{product.review_count ?? 0} ratings</Text>
            </View>
          ) : null}

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(product.price)}</Text>
            <View style={[
              styles.stockBadge,
              (!product.in_stock || product.stock <= 0) && styles.stockBadgeMuted,
            ]}>
              <Text style={[
                styles.stockText,
                (!product.in_stock || product.stock <= 0) && styles.stockTextMuted,
              ]}>
                {product.in_stock && product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
              </Text>
            </View>
          </View>

          <View style={styles.quickStrip}>
            <View style={styles.quickItem}>
              <MiniIcon name="delivery" />
              <Text style={styles.quickText}>Fast local delivery</Text>
            </View>
            <View style={styles.quickItem}>
              <MiniIcon name="shield" />
              <Text style={styles.quickText}>Easy returns</Text>
            </View>
          </View>

          <Pressable style={styles.findSimilarButton} onPress={handleFindSimilar}>
            <CameraIcon color={Colors.primaryDark} />
            <Text style={styles.findSimilarText}>Find Similar</Text>
          </Pressable>

          {product.seller?.name ? (
            <View style={styles.sellerRow}>
              {product.seller.avatar_url ? (
                <CachedImage source={{ uri: product.seller.avatar_url }} style={styles.sellerAvatarImage} contentFit="cover" />
              ) : (
                <View style={styles.sellerAvatar}>
                  <Text style={styles.sellerInitial}>{product.seller.name[0]?.toUpperCase()}</Text>
                </View>
              )}
              <View>
                <Text style={styles.sellerLabel}>Sold by</Text>
                <Text style={styles.sellerName}>{product.seller.name}</Text>
                {product.seller.contact_number ? (
                  <Text style={styles.sellerMeta}>{product.seller.contact_number}</Text>
                ) : null}
                {product.seller.address ? (
                  <Text style={styles.sellerMeta}>{product.seller.address}</Text>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.deliveryCard}>
            <View style={styles.deliveryHeader}>
              <View style={styles.deliveryIcon}>
                <MiniIcon name="delivery" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.blockTitle}>Delivery details</Text>
                <Text style={styles.deliveryLine}>
                  {product.delivery?.label ?? 'Delivery estimate available at checkout'}
                </Text>
              </View>
            </View>
            <View style={styles.deliveryMetaGrid}>
              <Text style={styles.deliveryMeta}>{product.delivery?.time_window ?? '10 AM - 7 PM'}</Text>
              <Text style={styles.deliveryMeta}>{product.return_policy_days ?? 7} day returns</Text>
              <Text style={styles.deliveryMeta}>Cash on delivery</Text>
              {product.delivery?.distance_km !== null && product.delivery?.distance_km !== undefined ? (
                <Text style={styles.deliveryMeta}>{product.delivery.distance_km} km away</Text>
              ) : null}
            </View>
          </View>

          {product.description ? (
            <View style={styles.detailBlock}>
              <Text style={styles.blockTitle}>Description</Text>
              <Text style={styles.description}>{product.description}</Text>
            </View>
          ) : null}

          <View style={styles.promiseRow}>
            <View style={styles.promiseItem}>
              <MiniIcon name="delivery" />
              <Text style={styles.promiseTitle}>Fast delivery</Text>
              <Text style={styles.promiseText}>Local seller fulfilment</Text>
            </View>
            <View style={styles.promiseItem}>
              <MiniIcon name="seller" />
              <Text style={styles.promiseTitle}>Direct purchase</Text>
              <Text style={styles.promiseText}>Buy from the product card</Text>
            </View>
          </View>
        </View>

        {highlights.length ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Product highlights</Text>
            <View style={styles.highlightsGrid}>
              {highlights.map(([key, value]) => (
                <View key={key} style={styles.highlightItem}>
                  <Text style={styles.highlightKey}>{key}</Text>
                  <Text style={styles.highlightValue}>{String(value ?? '-')}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Ratings and reviews</Text>
          {rating > 0 ? (
            <View style={styles.reviewSummary}>
              <Text style={styles.bigRating}>{rating.toFixed(1)} *</Text>
              <Text style={styles.reviewSummaryText}>
                based on {product.review_count ?? reviews.length} ratings by verified buyers
              </Text>
            </View>
          ) : null}
          {reviews.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reviewRow}>
              {reviews.map((review) => (
                <View key={review.id} style={styles.reviewCard}>
                  <Text style={styles.reviewTitle}>{review.rating.toFixed(0)} * {review.title ?? 'Loved it'}</Text>
                  <Text style={styles.reviewBody} numberOfLines={3}>{review.body ?? 'Good product quality.'}</Text>
                  <Text style={styles.reviewUser}>{review.user_name}</Text>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.description}>No reviews yet.</Text>
          )}
        </View>

        {similarProducts.length ? (
          <View style={styles.sectionCardPlain}>
            <Text style={styles.sectionTitle}>Similar Products</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.similarRow}>
              {similarProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  compact
                  onPress={(nextProduct) => router.push({
                    pathname: '/product/[productId]',
                    params: { productId: nextProduct.id },
                  })}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.ctaBar}>
        <Pressable
          style={[styles.cartBtn, (!product.in_stock || product.stock <= 0) && styles.cartBtnDisabled]}
          disabled={!product.in_stock || product.stock <= 0 || addingToCart}
          onPress={handleAddToCart}
        >
          {addingToCart ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.cartText}>Add to Cart</Text>
          )}
        </Pressable>
        <Pressable
          style={[styles.buyBtn, (!product.in_stock || product.stock <= 0) && styles.buyBtnDisabled]}
          disabled={!product.in_stock || product.stock <= 0}
          onPress={handleCheckout}
        >
          <Text style={styles.buyText}>Buy now</Text>
        </Pressable>
      </View>
      <WishlistCollectionPicker
        visible={wishlistPickerVisible}
        productId={product.id}
        productName={product.name}
        onClose={() => setWishlistPickerVisible(false)}
        onSaved={() => setWishlisted(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFF9FB',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[5],
    backgroundColor: Colors.white,
    gap: Spacing[3],
  },
  helperText: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  darkBtn: {
    backgroundColor: Colors.ink,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
    borderRadius: Radius.md,
  },
  darkBtnText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  topBar: {
    height: 54,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  iconBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: Colors.textPrimary,
    fontSize: 34,
    lineHeight: 36,
  },
  topTitle: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  scroll: {
    paddingBottom: 118,
  },
  hero: {
    backgroundColor: '#FFF8FA',
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    width: SCREEN_WIDTH,
    height: Math.min(SCREEN_WIDTH * 0.9, 410),
  },
  heroActions: {
    position: 'absolute',
    top: Spacing[4],
    right: Spacing[4],
    gap: Spacing[2],
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  tryOnRoundBtn: {
    backgroundColor: 'rgba(255,240,243,0.96)',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    zIndex: 3,
    elevation: 4,
  },
  roundBtnText: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 28,
  },
  wishlistActive: {
    color: Colors.primary,
  },
  shareText: {
    color: Colors.primary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  heroLabel: {
    position: 'absolute',
    left: Spacing[4],
    bottom: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  heroLabelText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
  },
  placeholderText: {
    color: Colors.primary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  thumbs: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[4],
    gap: Spacing[2],
    backgroundColor: '#FFF8FA',
  },
  thumb: {
    width: 62,
    height: 62,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.gray200,
  },
  thumbActive: {
    borderColor: Colors.primary,
  },
  card: {
    margin: Spacing[4],
    padding: Spacing[5],
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    gap: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 3,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[3],
  },
  category: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  vyomPick: {
    backgroundColor: Colors.primaryBg,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
  },
  vyomPickText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  name: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
    lineHeight: 29,
  },
  company: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  ratingScore: {
    color: Colors.green,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  ratingMeta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  price: {
    color: Colors.textPrimary,
    fontSize: FontSize['2xl'],
    fontWeight: '900',
  },
  stockBadge: {
    backgroundColor: Colors.primaryBg,
    borderColor: Colors.primaryBorder,
    borderWidth: 1,
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  stockBadgeMuted: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorBorder,
  },
  stockText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  stockTextMuted: {
    color: Colors.error,
  },
  quickStrip: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  quickItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#FFF8FA',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    padding: Spacing[3],
  },
  quickText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
    flex: 1,
    lineHeight: 16,
  },
  findSimilarButton: {
    minHeight: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  findSimilarText: {
    color: Colors.primaryDark,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    padding: Spacing[3],
    backgroundColor: '#FFF8FA',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  sellerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerAvatarImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  sellerInitial: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  sellerLabel: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  sellerName: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    marginTop: 2,
  },
  sellerMeta: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 3,
    maxWidth: SCREEN_WIDTH - 132,
  },
  deliveryCard: {
    backgroundColor: '#FFF6F8',
    borderRadius: Radius.lg,
    padding: Spacing[4],
    gap: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  deliveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  deliveryIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryLine: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    marginTop: 4,
  },
  deliveryMetaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
  },
  deliveryMeta: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '800',
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 7,
  },
  detailBlock: {
    gap: Spacing[2],
  },
  blockTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  description: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 21,
    fontWeight: '600',
  },
  promiseRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  promiseItem: {
    flex: 1,
    backgroundColor: '#FFF8FA',
    borderRadius: Radius.md,
    padding: Spacing[3],
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  promiseTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  promiseText: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '600',
    lineHeight: 16,
  },
  sectionCard: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[4],
    padding: Spacing[5],
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    gap: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionCardPlain: {
    marginBottom: Spacing[4],
    gap: Spacing[3],
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
    paddingHorizontal: Spacing[4],
  },
  highlightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  highlightItem: {
    width: '47%',
    borderRadius: Radius.md,
    backgroundColor: '#FFF8FA',
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  highlightKey: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginBottom: 4,
  },
  highlightValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    lineHeight: 19,
  },
  reviewSummary: {
    gap: Spacing[1],
  },
  bigRating: {
    color: Colors.primary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  reviewSummaryText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  reviewRow: {
    gap: Spacing[3],
  },
  reviewCard: {
    width: 260,
    borderRadius: Radius.md,
    backgroundColor: '#FFF8FA',
    padding: Spacing[4],
    gap: Spacing[2],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  reviewTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  reviewBody: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
    lineHeight: 20,
  },
  reviewUser: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginTop: Spacing[2],
  },
  similarRow: {
    paddingHorizontal: Spacing[4],
    gap: Spacing[3],
  },
  ctaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[5],
    flexDirection: 'row',
    gap: Spacing[3],
  },
  cartBtn: {
    flex: 1,
    height: 50,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtnDisabled: {
    opacity: 0.55,
  },
  cartText: {
    color: Colors.primaryDark,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  buyBtn: {
    flex: 1.35,
    height: 50,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtnDisabled: {
    backgroundColor: Colors.gray300,
  },
  buyText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});
