import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LivestreamProduct } from '@/types/livestream.types';

interface PinnedProductStripProps {
  product: LivestreamProduct;
  onBuyNow: () => void;
}

export function PinnedProductStrip({ product, onBuyNow }: PinnedProductStripProps) {
  const slide = useRef(new Animated.Value(56)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(slide, {
      toValue: 0,
      useNativeDriver: true,
      tension: 75,
      friction: 9,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.03, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [product.id, pulse, slide]);

  const discount = product.originalPrice > 0
    ? Math.max(
      0,
      Math.round(((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100),
    )
    : 0;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY: slide }] }]}>
      <View style={styles.thumbnailWrap}>
        {product.thumbnail ? (
          <Image source={{ uri: product.thumbnail }} style={styles.thumbnail} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailFallback]}>
            <Text style={styles.thumbnailFallbackText}>LIVE</Text>
          </View>
        )}
        {discount > 0 ? (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discount}%</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.salePrice}>₹{product.discountedPrice.toLocaleString('en-IN')}</Text>
          {product.originalPrice > product.discountedPrice ? (
            <Text style={styles.originalPrice}>₹{product.originalPrice.toLocaleString('en-IN')}</Text>
          ) : null}
        </View>
        <Text style={styles.stock}>
          {product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}
        </Text>
      </View>

      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <TouchableOpacity
          activeOpacity={0.86}
          style={[styles.cta, product.stock <= 0 && styles.ctaDisabled]}
          disabled={product.stock <= 0}
          onPress={onBuyNow}
        >
          <Text style={styles.ctaText}>Buy now</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#180B12',
    borderTopWidth: 1,
    borderTopColor: '#3B1A26',
  },
  thumbnailWrap: {
    position: 'relative',
  },
  thumbnail: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#2B1620',
  },
  thumbnailFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailFallbackText: {
    color: '#FF7B94',
    fontSize: 11,
    fontWeight: '900',
  },
  discountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#FF2D55',
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  info: {
    flex: 1,
  },
  name: {
    color: '#F7F6F8',
    fontSize: 13,
    fontWeight: '800',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  salePrice: {
    color: '#FF6D8A',
    fontSize: 16,
    fontWeight: '900',
  },
  originalPrice: {
    color: '#857985',
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'line-through',
  },
  stock: {
    color: '#C9C5CC',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  cta: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FF2D55',
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
});
