import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { showToast } from '@/components/common/Toast';
import { orderWishlistService } from '@/services/orderWishlistService';
import { productService } from '@/services/productService';
import { useAppTheme } from '@/store/themeStore';
import type { WishlistCollectionDto } from '@/types/orderWishlist.types';
import { invalidateProducts, invalidateWishlist } from '@/utils/invalidateQueries';

interface Props {
  visible: boolean;
  productId: string;
  productName?: string;
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_COLLECTION_NAME = 'My Wishlist';

export default function WishlistCollectionPicker({ visible, productId, productName, onClose, onSaved }: Props) {
  const appTheme = useAppTheme();
  const [collections, setCollections] = useState<WishlistCollectionDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (!visible) return;

    let alive = true;
    setLoading(true);
    orderWishlistService.getWishlistCollections()
      .then((data) => {
        if (!alive) return;
        setCollections(data);
        const defaultCollection = data.find((collection) => collection.name === DEFAULT_COLLECTION_NAME) ?? data[0];
        setSelectedIds(defaultCollection ? [defaultCollection.id] : []);
      })
      .catch((error: any) => showToast(error?.message || 'Unable to load collections', 'error'))
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [visible]);

  const selectedCount = selectedIds.length;
  const disabled = loading || saving;

  const toggle = (collectionId: string) => {
    setSelectedIds((current) =>
      current.includes(collectionId)
        ? current.filter((id) => id !== collectionId)
        : [...current, collectionId],
    );
  };

  const createCollection = async () => {
    const name = newName.trim();
    if (!name || creating) return;

    try {
      setCreating(true);
      const collection = await orderWishlistService.createWishlistCollection(name);
      setCollections((current) => [...current, collection]);
      setSelectedIds((current) => [...new Set([...current, collection.id])]);
      setNewName('');
      showToast('Collection created');
    } catch (error: any) {
      showToast(error?.message || 'Unable to create collection', 'error');
    } finally {
      setCreating(false);
    }
  };

  const save = async () => {
    if (!selectedIds.length) {
      showToast('Select at least one collection', 'error');
      return;
    }

    try {
      setSaving(true);
      await productService.addToWishlist(productId, selectedIds);
      invalidateWishlist();
      invalidateProducts(productId);
      showToast(selectedCount === 1 ? 'Saved to wishlist' : `Saved to ${selectedCount} collections`);
      onSaved();
      onClose();
    } catch (error: any) {
      showToast(error?.message || 'Wishlist update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const title = useMemo(() => {
    if (!productName) return 'Save item to...';
    return productName.length > 32 ? `${productName.slice(0, 29)}...` : productName;
  }, [productName]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFillObject} onPress={disabled ? undefined : onClose} />
        <View style={[styles.sheet, { backgroundColor: appTheme.colors.surface }]}>
          <View style={[styles.header, { borderBottomColor: appTheme.colors.border }]}>
            <Pressable style={styles.closeBtn} onPress={disabled ? undefined : onClose}>
              <Text style={[styles.closeText, { color: appTheme.colors.text }]}>x</Text>
            </Pressable>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: appTheme.colors.text }]}>Save item to...</Text>
              <Text style={[styles.subtitle, { color: appTheme.colors.subtle }]} numberOfLines={1}>{title}</Text>
            </View>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
            <View style={styles.createRow}>
              <View style={[styles.createIcon, { backgroundColor: appTheme.isDark ? 'rgba(14,165,233,0.14)' : '#F4F8FF' }]}>
                <Text style={styles.createIconText}>+</Text>
              </View>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="Create a new collection"
                placeholderTextColor={Colors.blue}
                style={[styles.input, { color: appTheme.colors.text }]}
                editable={!creating && !saving}
                returnKeyType="done"
                onSubmitEditing={createCollection}
              />
              {newName.trim() ? (
                <Pressable style={styles.addBtn} onPress={createCollection} disabled={creating || saving}>
                  <Text style={styles.addBtnText}>{creating ? '...' : 'Add'}</Text>
                </Pressable>
              ) : null}
            </View>

            {loading ? (
              <View style={styles.loading}>
                <ActivityIndicator color={Colors.primary} />
                <Text style={[styles.loadingText, { color: appTheme.colors.muted }]}>Loading collections</Text>
              </View>
            ) : (
              collections.map((collection) => {
                const selected = selectedIds.includes(collection.id);
                const preview = collection.preview_images?.[0];
                return (
                  <Pressable
                    key={collection.id}
                    style={({ pressed }) => [styles.collectionRow, pressed && { backgroundColor: appTheme.colors.input }]}
                    onPress={() => toggle(collection.id)}
                    disabled={saving}
                  >
                    {preview ? (
                      <CachedImage source={{ uri: preview }} style={styles.thumb} contentFit="cover" />
                    ) : (
                      <View style={[styles.thumb, styles.defaultThumb, { backgroundColor: appTheme.colors.primarySoft }]}>
                        <Text style={styles.heart}>♥</Text>
                      </View>
                    )}
                    <View style={styles.collectionInfo}>
                      <Text style={[styles.collectionName, { color: appTheme.colors.text }]}>{collection.name}</Text>
                      <Text style={styles.collectionMeta}>Private · {collection.item_count} items</Text>
                    </View>
                    <View style={[styles.checkbox, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border }, selected && styles.checkboxSelected]}>
                      {selected ? <Text style={styles.check}>✓</Text> : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: appTheme.colors.border }]}>
            <Pressable
              style={[styles.doneBtn, (!selectedIds.length || saving) && styles.doneBtnDisabled]}
              onPress={save}
              disabled={!selectedIds.length || saving}
            >
              <Text style={styles.doneText}>{saving ? 'Saving...' : 'Done'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadow.md,
  },
  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing[3],
  },
  closeBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 34,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 3,
  },
  content: {
    maxHeight: 390,
  },
  contentInner: {
    paddingVertical: Spacing[3],
  },
  createRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
  },
  createIcon: {
    width: 58,
    height: 58,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createIconText: {
    color: Colors.blue,
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    fontSize: FontSize.base,
    fontWeight: '800',
    minHeight: 48,
  },
  addBtn: {
    minWidth: 52,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[3],
  },
  addBtnText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  loading: {
    alignItems: 'center',
    paddingVertical: Spacing[8],
    gap: Spacing[2],
  },
  loadingText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  collectionRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: Radius.sm,
    backgroundColor: Colors.gray100,
  },
  defaultThumb: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    color: Colors.primary,
    fontSize: 30,
    fontWeight: '900',
  },
  collectionInfo: {
    flex: 1,
    gap: 5,
  },
  collectionName: {
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  collectionMeta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  checkbox: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: Colors.blue,
    borderColor: Colors.blue,
  },
  check: {
    color: Colors.white,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[5],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: {
    height: 52,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnDisabled: {
    opacity: 0.55,
  },
  doneText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
});
