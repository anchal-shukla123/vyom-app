import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, FontSize, Spacing } from '@/constants';
import { useFeaturedProducts, useForYouProducts, useProducts } from '@/hooks/useProducts';
import { useAppTheme } from '@/store/themeStore';
import { BuyerLocation } from '@/hooks/useBuyerLocation';
import { Product } from '@/types/product.types';
import ProductCard from './ProductCard';

interface Props {
  title: string;
  mode: 'trending' | 'for-you';
  searchQuery?: string;
  location?: BuyerLocation | null;
  onProductPress: (product: Product) => void;
}

export default function ProductsSection({
  title,
  mode,
  searchQuery = '',
  location = null,
  onProductPress,
}: Props) {
  const appTheme = useAppTheme();
  const isTrending = mode === 'trending';
  const semanticSearch = searchQuery.trim();
  const trending = useFeaturedProducts(12, isTrending, {
    latitude: location?.latitude,
    longitude: location?.longitude,
  });
  const forYou = useForYouProducts({
    latitude: location?.latitude,
    longitude: location?.longitude,
    limit: 12,
    enabled: !isTrending,
  });
  const searchResults = useProducts({
    search: semanticSearch,
    pageSize: 12,
    latitude: location?.latitude,
    longitude: location?.longitude,
    enabled: Boolean(semanticSearch),
  });

  const source = semanticSearch ? searchResults : isTrending ? trending : forYou;
  const products = useMemo(() => {
    return source.products;
  }, [source.products]);

  return (
    <View style={styles.section}>
      {title ? (
        <View style={styles.header}>
          <Text style={[styles.title, { color: appTheme.colors.text }]}>{title}</Text>
          {mode === 'for-you' && location ? (
            <Text style={[styles.subtitle, { color: appTheme.colors.subtle }]}>Closest to your saved location</Text>
          ) : null}
        </View>
      ) : null}

      {source.loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : source.error ? (
        <View style={[styles.emptyState, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
          <Text style={[styles.emptyText, { color: appTheme.colors.muted }]}>{source.error}</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
          <Text style={[styles.emptyText, { color: appTheme.colors.muted }]}>No products found</Text>
        </View>
      ) : mode === 'trending' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalRow}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              compact
              onPress={onProductPress}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.grid}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onPress={onProductPress}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing[6],
  },
  header: {
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[3],
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  subtitle: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 4,
  },
  loader: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalRow: {
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
    paddingBottom: Spacing[1],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
  },
  emptyState: {
    marginHorizontal: Spacing[5],
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  emptyText: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
});
