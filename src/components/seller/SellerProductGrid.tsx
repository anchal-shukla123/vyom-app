import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, FontSize, Radius, Spacing, Shadow } from '@/constants';
import { SellerProduct } from '@/types/seller.types';

interface Props {
  loading: boolean;
  products: SellerProduct[];
  onProductPress: (productId: string, index: number) => void;
}

export default function SellerProductGrid({ loading, products, onProductPress }: Props) {
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (!products.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>No products posted yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {products.map((product, index) => (
        <Pressable
          key={product.id}
          style={styles.card}
          onPress={() => onProductPress(product.id, index)}
        >
          <View style={styles.imageWrap}>
            {product.image_url ? (
              <Image source={{ uri: product.image_url }} style={styles.image} />
            ) : (
              <Text style={styles.placeholderText}>Vyom</Text>
            )}
          </View>
          <View style={styles.copy}>
            <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
            <Text style={styles.price}>INR {Number(product.price || 0).toLocaleString('en-IN')}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
    padding: Spacing[4],
  },
  card: {
    width: '31.5%',
    overflow: 'hidden',
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    ...Shadow.sm,
  },
  imageWrap: {
    aspectRatio: 1,
    backgroundColor: '#FFF4F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  placeholderText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  copy: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing[2],
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  name: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  price: {
    color: '#FFE1EA',
    fontSize: FontSize.xs,
    fontWeight: '900',
    marginTop: 1,
  },
  center: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
  },
  empty: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
  },
});
