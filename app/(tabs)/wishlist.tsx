import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { orderWishlistService } from '@/services/orderWishlistService';
import type { WishlistCollectionDto, WishlistItemDto } from '@/types/orderWishlist.types';
import { showToast } from '@/components/common/Toast';
import { useAppTheme } from '@/store/themeStore';
import { invalidateCart, invalidateProducts, invalidateWishlist } from '@/utils/invalidateQueries';

function AnimatedRow({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, delay: Math.min(index * 35, 180), useNativeDriver: true }),
      Animated.timing(shift, { toValue: 0, duration: 220, delay: Math.min(index * 35, 180), useNativeDriver: true }),
    ]).start();
  }, [index, opacity, shift]);

  return <Animated.View style={{ opacity, transform: [{ translateY: shift }] }}>{children}</Animated.View>;
}

const firstImage = (item: WishlistItemDto) => item.product.image_url || null;

function PreviewGrid({ images, count }: { images: string[]; count: number }) {
  const appTheme = useAppTheme();
  const slots = images.slice(0, 4);
  while (slots.length < 4) slots.push('');

  return (
    <View style={[styles.previewGrid, { backgroundColor: appTheme.colors.input }]}>
      {slots.map((image, index) => {
        const more = index === 3 && count > 4;
        return (
          <View key={`${image || 'empty'}-${index}`} style={[styles.previewCell, { backgroundColor: appTheme.colors.surface }]}>
            {image ? <CachedImage source={{ uri: image }} style={styles.previewImage} contentFit="cover" /> : <View style={[styles.previewEmpty, { backgroundColor: appTheme.colors.primarySoft }]} />}
            {more ? (
              <View style={styles.moreOverlay}>
                <Text style={styles.moreText}>+ {count - 3} more</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function WishlistScreen() {
  const insets = useSafeAreaInsets();
  const appTheme = useAppTheme();
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [collections, setCollections] = useState<WishlistCollectionDto[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newCollection, setNewCollection] = useState('');

  const selectedCollection = useMemo(
    () => collections.find((collection) => collection.id === selectedCollectionId) ?? null,
    [collections, selectedCollectionId],
  );

  const collectionItems = useMemo(() => {
    if (!selectedCollection) return [];
    const productIds = new Set(selectedCollection.product_ids);
    return items.filter((item) => productIds.has(item.product_id));
  }, [items, selectedCollection]);

  const load = useCallback(async () => {
    try {
      const [wishlistItems, wishlistCollections] = await Promise.all([
        orderWishlistService.getWishlist(),
        orderWishlistService.getWishlistCollections(),
      ]);
      setItems(wishlistItems);
      setCollections(wishlistCollections);
    } catch (e: any) {
      showToast(e.message || 'Failed to load wishlist', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleBack = useCallback(() => {
    if (selectedCollection) {
      setSelectedCollectionId(null);
      return;
    }
    router.replace('/(tabs)/settings');
  }, [selectedCollection]);

  const createCollection = async () => {
    const name = newCollection.trim();
    if (!name || creating) {
      if (!name) showToast('Enter a collection name', 'error');
      return;
    }

    try {
      setCreating(true);
      const created = await orderWishlistService.createWishlistCollection(name);
      setCollections((prev) => [...prev, created]);
      setNewCollection('');
      showToast('Collection created');
    } catch (e: any) {
      showToast(e.message || 'Create collection failed', 'error');
    } finally {
      setCreating(false);
    }
  };

  const remove = async (productId: string) => {
    const prevItems = items;
    const prevCollections = collections;
    setItems((current) => current.filter((item) => item.product_id !== productId));
    setCollections((current) =>
      current.map((collection) => ({
        ...collection,
        item_count: collection.product_ids.includes(productId) ? Math.max(0, collection.item_count - 1) : collection.item_count,
        product_ids: collection.product_ids.filter((id) => id !== productId),
        preview_images: collection.preview_images,
      })),
    );

    try {
      await orderWishlistService.removeWishlist(productId);
      invalidateWishlist();
      invalidateProducts(productId);
      showToast('Removed from wishlist');
    } catch (e: any) {
      setItems(prevItems);
      setCollections(prevCollections);
      showToast(e.message || 'Remove failed', 'error');
    }
  };

  const addToCart = async (productId: string) => {
    try {
      await orderWishlistService.addWishlistToCart(productId);
      invalidateCart();
      showToast('Added to cart');
    } catch (e: any) {
      showToast(e.message || 'Add to cart failed', 'error');
    }
  };

  const openProduct = (productId: string) => {
    router.push({ pathname: '/product/[productId]', params: { productId } });
  };

  const renderCollection = ({ item, index }: { item: WishlistCollectionDto; index: number }) => (
    <AnimatedRow index={index}>
      <Pressable
        style={({ pressed }) => [
          styles.collectionCard,
          { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
          pressed && styles.pressed,
        ]}
        onPress={() => setSelectedCollectionId(item.id)}
      >
        <PreviewGrid images={item.preview_images} count={item.item_count} />
        <View style={styles.collectionBody}>
          <Text style={[styles.collectionTitle, { color: appTheme.colors.text }]}>{item.name}</Text>
          <Text style={[styles.collectionMeta, { color: appTheme.colors.subtle }]}>Private - {item.item_count} items</Text>
        </View>
      </Pressable>
    </AnimatedRow>
  );

  const renderItem = ({ item, index }: { item: WishlistItemDto; index: number }) => (
    <AnimatedRow index={index}>
      <Pressable
        style={({ pressed }) => [
          styles.itemCard,
          { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
          pressed && styles.pressed,
        ]}
        onPress={() => openProduct(item.product_id)}
      >
        <View style={[styles.itemImageWrap, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
          {firstImage(item) ? (
            <CachedImage source={{ uri: firstImage(item)! }} style={styles.itemImage} contentFit="contain" />
          ) : (
            <View style={[styles.itemPlaceholder, { backgroundColor: appTheme.colors.primarySoft }]}>
              <Text style={styles.itemPlaceholderText}>Vyom</Text>
            </View>
          )}
        </View>
        <View style={styles.itemInfo}>
          <Text style={[styles.itemName, { color: appTheme.colors.text }]} numberOfLines={2}>{item.product.name}</Text>
          <Text style={[styles.shopName, { color: appTheme.colors.subtle }]} numberOfLines={1}>{item.product.shop_name || 'Local Shop'}</Text>
          <Text style={[styles.price, { color: appTheme.colors.text }]}>Rs {Number(item.product.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</Text>
          <View style={styles.itemActions}>
            {item.product.in_stock ? (
              <Pressable style={styles.cartBtn} onPress={() => addToCart(item.product_id)}>
                <Text style={styles.cartBtnText}>Add to Cart</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.removeBtn} onPress={() => remove(item.product_id)}>
              <Text style={styles.removeBtnText}>Remove</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </AnimatedRow>
  );

  return (
    <View style={[styles.screen, { backgroundColor: appTheme.colors.background }]}>
      <View style={[styles.hero, { paddingTop: insets.top + 8, backgroundColor: appTheme.isDark ? appTheme.colors.surface : Colors.primary, borderBottomColor: appTheme.colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Text style={styles.backArrow}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {selectedCollection ? selectedCollection.name : 'Wishlist & Collections'}
        </Text>
      </View>

      {selectedCollection ? (
        <View style={[styles.detailHeader, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
          <Text style={[styles.detailMeta, { color: appTheme.colors.subtle }]}>Private - {collectionItems.length} items</Text>
        </View>
      ) : (
        <View style={[styles.tabs, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
          <View style={[styles.tab, styles.tabActive]}>
            <Text style={[styles.tabText, styles.tabTextActive]}>My collections</Text>
          </View>
          <View style={styles.tab}>
            <Text style={[styles.tabText, { color: appTheme.colors.muted }]}>Collections I follow</Text>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={[styles.empty, { color: appTheme.colors.muted }]}>Loading wishlist</Text>
        </View>
      ) : selectedCollection ? (
        <FlatList
          data={collectionItems}
          keyExtractor={(item) => item.product_id}
          numColumns={2}
          columnWrapperStyle={styles.itemRow}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary} progressBackgroundColor={appTheme.colors.surface} />}
          contentContainerStyle={styles.itemsContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: appTheme.colors.text }]}>No items here yet</Text>
              <Text style={[styles.empty, { color: appTheme.colors.muted }]}>Save products into this collection to find them here.</Text>
            </View>
          }
          renderItem={renderItem}
        />
      ) : (
        <>
          <FlatList
            data={collections}
            keyExtractor={(item) => item.id}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary} progressBackgroundColor={appTheme.colors.surface} />}
            contentContainerStyle={styles.collectionsContent}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptyTitle, { color: appTheme.colors.text }]}>No collections yet</Text>
                <Text style={[styles.empty, { color: appTheme.colors.muted }]}>Create a collection or save a product to start your wishlist.</Text>
              </View>
            }
            renderItem={renderCollection}
          />
          <View style={[styles.createDock, { paddingBottom: Math.max(insets.bottom, 10), backgroundColor: appTheme.colors.surface, borderTopColor: appTheme.colors.border }]}>
            <View style={[styles.createBox, { backgroundColor: appTheme.colors.input }]}>
              <TextInput
                value={newCollection}
                onChangeText={setNewCollection}
                placeholder="Create a new collection"
                placeholderTextColor={Colors.blue}
                style={[styles.createInput, { color: appTheme.colors.text }]}
                editable={!creating}
                returnKeyType="done"
                onSubmitEditing={createCollection}
              />
              <Pressable style={styles.createBtn} onPress={createCollection} disabled={creating}>
                <Text style={styles.createBtnText}>{creating ? '...' : '+'}</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}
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
    fontSize: 30,
    color: Colors.white,
    lineHeight: 34,
    fontWeight: '800',
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '900',
    color: Colors.white,
    marginLeft: Spacing[2],
  },
  tabs: {
    height: 76,
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Colors.blue,
  },
  tabText: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '800',
  },
  tabTextActive: {
    color: Colors.blue,
  },
  detailHeader: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  detailMeta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  collectionsContent: {
    padding: Spacing[4],
    paddingBottom: 120,
    gap: Spacing[4],
  },
  collectionCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.gray200,
    overflow: 'hidden',
    marginBottom: Spacing[4],
    ...Shadow.sm,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  previewGrid: {
    height: 126,
    flexDirection: 'row',
    gap: 4,
    padding: 6,
    backgroundColor: Colors.gray100,
  },
  previewCell: {
    flex: 1,
    backgroundColor: Colors.white,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewEmpty: {
    flex: 1,
    backgroundColor: Colors.primaryBg,
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  collectionBody: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[4],
    gap: Spacing[2],
  },
  collectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  collectionMeta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  createDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[3],
    paddingTop: Spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
  },
  createBox: {
    minHeight: 54,
    borderRadius: Radius.sm,
    borderWidth: 1.2,
    borderColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing[4],
  },
  createInput: {
    flex: 1,
    minHeight: 52,
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  createBtn: {
    width: 58,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBtnText: {
    color: Colors.blue,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
  },
  itemsContent: {
    padding: Spacing[3],
    paddingBottom: 110,
  },
  itemRow: {
    gap: Spacing[3],
  },
  itemCard: {
    flex: 1,
    minHeight: 300,
    backgroundColor: Colors.white,
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  itemImageWrap: {
    height: 158,
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
  },
  itemPlaceholderText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  itemInfo: {
    padding: Spacing[3],
    gap: 6,
  },
  itemName: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    lineHeight: 18,
    minHeight: 36,
  },
  shopName: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  price: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  itemActions: {
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  cartBtn: {
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtnText: {
    color: Colors.blue,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  removeBtn: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  emptyWrap: { alignItems: 'center', marginTop: 56, paddingHorizontal: 24 },
  emptyTitle: { color: Colors.textPrimary, fontWeight: '900', fontSize: FontSize.base },
  empty: { textAlign: 'center', color: Colors.textSecondary, marginTop: 6, fontWeight: '700' },
});
