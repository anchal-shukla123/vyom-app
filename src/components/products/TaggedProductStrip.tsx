import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Spacing } from '@/constants';
import { FeedProduct } from '@/types/feed.types';

const formatPrice = (price: number) =>
  `Rs ${Number(price ?? 0).toLocaleString('en-IN')}`;

interface Props {
  product: FeedProduct;
  onPress: () => void;
}

export default function TaggedProductStrip({ product, onPress }: Props) {
  const imageUri = product.images?.[0];

  return (
    <Pressable style={styles.wrap} onPress={onPress}>
      <View style={styles.left}>
        {imageUri ? (
          <CachedImage source={{ uri: imageUri }} style={styles.thumb} contentFit="cover" />
        ) : null}
        <View style={styles.textBlock}>
          <Text style={styles.label}>Shop Now</Text>
          <Text style={styles.name} numberOfLines={1}>
            {product.name} - {formatPrice(product.price)}
          </Text>
        </View>
      </View>
      <Text style={styles.chevron}>{'>'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 48,
    backgroundColor: Colors.blue,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  thumb: {
    width: 34,
    height: 34,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  textBlock: {
    flex: 1,
  },
  label: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
    marginBottom: 1,
  },
  name: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  chevron: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 30,
    marginLeft: Spacing[2],
  },
});
