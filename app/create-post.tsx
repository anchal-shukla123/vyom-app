import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import ModeTabs      from '@/components/create/ModeTabs';
import MediaPicker   from '@/components/create/MediaPicker';
import HashtagPicker from '@/components/create/HashtagPicker';
import ToggleRow     from '@/components/create/ToggleRow';
import { Colors, FontSize, Spacing, Radius, Shadow } from '@/constants';
import { CreationMode, MediaItem, CreatePostPayload } from '@/types/database.types';
import {
  createPost, createProduct, startLiveStream, fetchMyProducts,
} from '@/services/postService';
import { useCreateStory } from '@/hooks/useStories';
import { useUser } from '@/store/authStore';

const MAX_CAPTION = 2200;

type MyProduct = { id: string; name: string; price: number; in_stock: boolean };
type ProductHighlightRow = { key: string; value: string };

const getScreenTitle = (mode: CreationMode) => {
  if (mode === 'reel') return 'Create Reel';
  if (mode === 'story') return 'Create Story';
  if (mode === 'live') return 'Go Live';
  if (mode === 'product') return 'Create Product';
  return 'Create Post';
};

const getSubmitLabel = (mode: CreationMode) => {
  if (mode === 'live') return 'Go Live';
  if (mode === 'product') return 'List';
  if (mode === 'story') return 'Share';
  return 'Post Now';
};

export default function CreatePostScreen() {
  const router = useRouter();
  const user   = useUser();
  const { mutateAsync: createStory } = useCreateStory();

  // ── Mode ──────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<CreationMode>('post');

  // ── Media ─────────────────────────────────────────────────────────────────
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);

  // ── Post form ─────────────────────────────────────────────────────────────
  const [caption,       setCaption]      = useState('');
  const [hashtags,      setHashtags]     = useState<string[]>(['#SummerVibes', '#LocalFashion', '#Indore']);
  const [taggedProduct, setTaggedProduct]= useState<MyProduct | null>(null);
  const [myProducts,    setMyProducts]   = useState<MyProduct[]>([]);

  // ── Toggles ───────────────────────────────────────────────────────────────
  const [allowComments, setAllowComments]= useState(true);
  const [shareToFeed,   setShareToFeed]  = useState(true);
  const [squadDeal,     setSquadDeal]    = useState(false);

  // ── Product form ──────────────────────────────────────────────────────────
  const [productName,  setProductName]  = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productStock, setProductStock] = useState('');
  const [productHighlights, setProductHighlights] = useState<ProductHighlightRow[]>([
    { key: '', value: '' },
  ]);
  const [packOf, setPackOf] = useState('1');

  const [submitting, setSubmitting] = useState(false);

  // ── Load products silently when mode becomes 'post' ───────────────────────
  // Wrapped in try/catch — if table doesn't exist yet, we just get empty list
  useEffect(() => {
    if (mode === 'post' && user?.id) {
      fetchMyProducts(user.id)
        .then(setMyProducts)
        .catch(() => setMyProducts([]));   // silent fail
    }
  }, [mode, user?.id]);

  // ─────────────────────────────────────────────────────────────────────────
  const handleModeChange = useCallback((m: CreationMode) => {
    setMode(m);
    setMediaItems([]);
    setCaption('');
    setTaggedProduct(null);
  }, []);

  const handleBack = useCallback(() => {
    router.replace('/(tabs)/settings');
  }, [router]);

  const updateProductHighlight = useCallback((
    index: number,
    field: keyof ProductHighlightRow,
    value: string,
  ) => {
    setProductHighlights((rows) =>
      rows.map((row, rowIndex) => (
        rowIndex === index ? { ...row, [field]: value } : row
      )),
    );
  }, []);

  const addProductHighlight = useCallback(() => {
    setProductHighlights((rows) => [...rows, { key: '', value: '' }]);
  }, []);

  const removeProductHighlight = useCallback((index: number) => {
    setProductHighlights((rows) => {
      if (rows.length === 1) return rows;
      return rows.filter((_, rowIndex) => rowIndex !== index);
    });
  }, []);

  const buildProductHighlights = useCallback(() => {
    const highlights = productHighlights.reduce<Record<string, string>>((acc, row) => {
      const key = row.key.trim();
      const value = row.value.trim();
      if (key && value) acc[key] = value;
      return acc;
    }, {});

    const cleanPackOf = packOf.trim();
    if (cleanPackOf) {
      const parsedPackOf = Number.parseInt(cleanPackOf, 10);
      const pieces = Number.isFinite(parsedPackOf) && parsedPackOf > 0 ? parsedPackOf : cleanPackOf;
      highlights['Pack of'] = `${pieces} ${String(pieces) === '1' ? 'piece' : 'pieces'}`;
    }

    return highlights;
  }, [packOf, productHighlights]);

  // ── Submit ────────────────────────────────────────────────────────────────
  const handlePost = async () => {
    if (!user) {
      Alert.alert('Not signed in', 'Please sign in to post.');
      return;
    }

    // ── Go Live ─────────────────────────────────────────────────────────
    if (mode === 'live') {
      if (!caption.trim()) {
        Alert.alert('Title required', 'Add a title for your live stream.');
        return;
      }
      setSubmitting(true);
      try {
        const session = await startLiveStream(user.id, caption.trim());
        router.replace({
          pathname: '/livestream/host/[sessionId]',
          params: { sessionId: session.id },
        });
      } catch (e: any) {
        Alert.alert('Error', e.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // ── Product listing ──────────────────────────────────────────────────
    if (mode === 'product') {
      if (!productName.trim()) {
        Alert.alert('Missing info', 'Please enter a product name.');
        return;
      }
      if (!productPrice || isNaN(parseFloat(productPrice))) {
        Alert.alert('Missing info', 'Please enter a valid price.');
        return;
      }
      if (!productStock || isNaN(parseInt(productStock, 10))) {
        Alert.alert('Missing info', 'Please enter a valid stock quantity.');
        return;
      }
      if (caption.trim() && caption.trim().length < 20) {
        Alert.alert('More detail needed', 'Please add a longer description or leave it empty.');
        return;
      }
      if (!packOf || isNaN(parseInt(packOf, 10)) || parseInt(packOf, 10) < 1) {
        Alert.alert('Missing info', 'Please enter how many pieces are in one pack.');
        return;
      }
      if (mediaItems.length === 0) {
        Alert.alert('Add photos', 'Please add at least one product photo.');
        return;
      }
      setSubmitting(true);
      try {
        await createProduct(
          user.id,
          productName.trim(),
          parseFloat(productPrice),
          parseInt(productStock, 10),
          mediaItems,
          undefined,
          caption.trim() || undefined,
          buildProductHighlights(),
        );
        Alert.alert('Listed! 🎉', 'Your product is now live.', [
          { text: 'OK', onPress: handleBack },
        ]);
      } catch (e: any) {
        Alert.alert('Error', e.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // ── Post / Reel / Story ──────────────────────────────────────────────
    if (mediaItems.length === 0) {
      Alert.alert('Add media', 'Please select at least one photo or video.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'story') {
        for (const item of mediaItems) {
          await createStory({
            mediaUri: item.uri,
            mediaType: item.type === 'video' ? 'VIDEO' : 'IMAGE',
            mediaWidth: item.width,
            mediaHeight: item.height,
            overlays: [],
            music: null,
            audience: 'FOLLOWERS',
            duration: 5000,
          });
        }

        Alert.alert(
          'Story Posted! 📖',
          mediaItems.length > 1
            ? `${mediaItems.length} story slides will be visible for 24 hours.`
            : 'Your story will be visible for 24 hours.',
          [{ text: 'OK', onPress: handleBack }],
        );
        return;
      }

      const payload: CreatePostPayload = {
        mode,
        mediaItems,
        caption:       caption.trim(),
        hashtags,
        productId:     taggedProduct?.id ?? null,
        allowComments,
        shareToFeed,
        squadDeal,
      };
      await createPost(user.id, payload);
      Alert.alert(
        'Posted! 🎉',
        'Your content is now live on the feed.',
        [{ text: 'OK', onPress: handleBack }],
      );
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────────────────────────────────

  const renderPostForm = () => (
    <>
      {/* Caption */}
      <View style={s.section}>
        <View style={s.sectionHead}>
          <Text style={s.sectionLabel}>Caption</Text>
          <Text style={s.charCount}>{caption.length}/{MAX_CAPTION}</Text>
        </View>
        <TextInput
          style={s.captionInput}
          multiline
          maxLength={MAX_CAPTION}
          placeholder={
            mode === 'reel'  ? 'Describe your reel…'   :
            mode === 'story' ? 'Add a caption…'         :
            "What's on your mind? Tell buyers about this…"
          }
          placeholderTextColor={Colors.gray400}
          value={caption}
          onChangeText={setCaption}
          textAlignVertical="top"
        />
      </View>

      {/* Hashtags */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>Tags</Text>
        <HashtagPicker tags={hashtags} onChange={setHashtags} />
      </View>

      {/* Tag a Product */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>Tag a Product</Text>
        {taggedProduct ? (
          <View style={s.productCard}>
            <View style={s.productIcon}>
              <View style={s.productIconInner} />
            </View>
            <View style={s.productMeta}>
              <Text style={s.productName}>{taggedProduct.name}</Text>
              <Text style={s.productPrice}>
                ₹{taggedProduct.price} · <Text style={{ color: Colors.success }}>In Stock</Text>
              </Text>
            </View>
            <TouchableOpacity onPress={() => setTaggedProduct(null)} style={s.productRemove}>
              <Text style={s.productRemoveText}>×</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={s.productEmpty}
            onPress={() => {
              if (myProducts.length > 0) {
                setTaggedProduct(myProducts[0]);
              } else {
                setTaggedProduct(null);
              }
            }}
          >
            <Text style={s.productEmptyText}>
              {myProducts.length > 0
                ? '+ Link a product from your catalogue'
                : 'No product tagged. Product tags are optional.'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Audience & Settings */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>Audience & Settings</Text>
        <ToggleRow label="Allow Comments" value={allowComments} onChange={setAllowComments} />
        <ToggleRow
          label="Share to Feed"
          description="Post visible to all nearby buyers"
          value={shareToFeed}
          onChange={setShareToFeed}
        />
        <ToggleRow
          label="Squad Deal"
          description="Attach a group discount to this post"
          value={squadDeal}
          onChange={setSquadDeal}
        />
      </View>
    </>
  );

  const renderProductForm = () => (
    <View style={s.section}>
      <Text style={s.sectionLabel}>Product Details</Text>

      <Text style={s.fieldLabel}>Product Name *</Text>
      <TextInput
        style={s.fieldInput}
        placeholder="e.g. Floral Cotton Kurti"
        placeholderTextColor={Colors.gray400}
        value={productName}
        onChangeText={setProductName}
      />

      <View style={s.fieldRow}>
        <View style={{ flex: 1 }}>
          <Text style={s.fieldLabel}>Price (₹) *</Text>
          <TextInput
            style={s.fieldInput}
            placeholder="599"
            placeholderTextColor={Colors.gray400}
            keyboardType="decimal-pad"
            value={productPrice}
            onChangeText={setProductPrice}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.fieldLabel}>Stock (qty) *</Text>
          <TextInput
            style={s.fieldInput}
            placeholder="50"
            placeholderTextColor={Colors.gray400}
            keyboardType="number-pad"
            value={productStock}
            onChangeText={setProductStock}
          />
        </View>
      </View>

      <Text style={s.fieldLabel}>Description (optional)</Text>
      <TextInput
        style={[s.captionInput, { minHeight: 80 }]}
        multiline
        placeholder="Describe the product…"
        placeholderTextColor={Colors.gray400}
        value={caption}
        onChangeText={setCaption}
        textAlignVertical="top"
      />

      <View style={s.highlightHeader}>
        <Text style={s.fieldLabel}>Product Highlights</Text>
        <TouchableOpacity
          style={s.addHighlightBtn}
          onPress={addProductHighlight}
          accessibilityRole="button"
          accessibilityLabel="Add product highlight"
        >
          <Text style={s.addHighlightText}>+</Text>
        </TouchableOpacity>
      </View>

      {productHighlights.map((row, index) => (
        <View style={s.highlightRow} key={`highlight_${index}`}>
          <TextInput
            style={[s.fieldInput, s.highlightInput]}
            placeholder={index === 0 ? 'Color' : 'Key'}
            placeholderTextColor={Colors.gray400}
            value={row.key}
            onChangeText={(value) => updateProductHighlight(index, 'key', value)}
          />
          <TextInput
            style={[s.fieldInput, s.highlightInput]}
            placeholder={index === 0 ? 'Red' : 'Value'}
            placeholderTextColor={Colors.gray400}
            value={row.value}
            onChangeText={(value) => updateProductHighlight(index, 'value', value)}
          />
          {productHighlights.length > 1 ? (
            <TouchableOpacity
              style={s.removeHighlightBtn}
              onPress={() => removeProductHighlight(index)}
              accessibilityRole="button"
              accessibilityLabel="Remove product highlight"
            >
              <Text style={s.removeHighlightText}>x</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ))}

      <Text style={s.fieldLabel}>Pack of *</Text>
      <TextInput
        style={s.fieldInput}
        placeholder="1"
        placeholderTextColor={Colors.gray400}
        keyboardType="number-pad"
        value={packOf}
        onChangeText={setPackOf}
      />
    </View>
  );

  const renderLiveForm = () => (
    <View style={s.section}>
      <Text style={s.sectionLabel}>Stream Title *</Text>
      <TextInput
        style={s.fieldInput}
        placeholder="e.g. Summer Sale — Live Now!"
        placeholderTextColor={Colors.gray400}
        value={caption}
        onChangeText={setCaption}
        maxLength={100}
        autoFocus
      />
      <View style={s.liveHint}>
        <Text style={s.liveHintEmoji}>📡</Text>
        <Text style={s.liveHintText}>
          Tapping "Go Live" starts your broadcast immediately and notifies nearby buyers.
        </Text>
      </View>
    </View>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ── Top bar ────────────────────────────────────────────────── */}
        <View style={s.topBar}>
          <TouchableOpacity style={s.backBtn} onPress={handleBack}>
            <Text style={s.backArrow}>‹</Text>
          </TouchableOpacity>

          <Text style={s.topTitle}>{getScreenTitle(mode)}</Text>

          <TouchableOpacity
            style={[s.postBtn, submitting && { opacity: 0.6 }]}
            onPress={handlePost}
            disabled={submitting}
          >
            {submitting
              ? <ActivityIndicator size="small" color={Colors.white} />
              : <Text style={s.postBtnText}>
                  {getSubmitLabel(mode)}
                </Text>
            }
          </TouchableOpacity>
        </View>

        {/* ── Mode tabs ──────────────────────────────────────────────── */}
        <ModeTabs selected={mode} onSelect={handleModeChange} />

        {/* ── Scrollable body ────────────────────────────────────────── */}
        <ScrollView
          style={s.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.bodyContent}
        >
          {/* Media picker — all modes except live */}
          {mode !== 'live' && (
            <MediaPicker
              selected={mediaItems}
              onChange={setMediaItems}
              maxItems={mode === 'reel' ? 1 : 10}
              variant={mode}
            />
          )}

          {/* Mode-specific form */}
          {mode === 'live'    ? renderLiveForm()    :
           mode === 'product' ? renderProductForm() :
                                renderPostForm()
          }

          <View style={{ height: Spacing[8] }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },

  // Top bar — matches AppHeader height exactly (52px)
  topBar: {
    height:            52,
    flexDirection:     'row',
    alignItems:        'center',
    paddingHorizontal: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
    backgroundColor:   Colors.white,
  },
  backBtn: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  backArrow: {
    fontSize: 30, color: Colors.inkMid,
    lineHeight: 36, marginTop: -2,
  },
  topTitle: {
    flex:          1,
    fontSize:      FontSize.lg,
    fontWeight:    '800',
    color:         Colors.textPrimary,
    textAlign:     'center',
    letterSpacing: 0,
    marginLeft:    -40,  // compensate for backBtn width to truly centre
  },
  postBtn: {
    backgroundColor:  Colors.primary,
    paddingHorizontal: Spacing[4],
    height:           36,
    borderRadius:     Radius.full,
    alignItems:       'center',
    justifyContent:   'center',
    minWidth:         84,
  },
  postBtnText: {
    fontSize:      FontSize.sm,
    fontWeight:    '700',
    color:         Colors.white,
    letterSpacing: 0.2,
  },

  body:        { flex: 1, backgroundColor: Colors.white },
  bodyContent: { paddingBottom: Spacing[6] },

  // Form sections
  section: {
    paddingHorizontal: Spacing[5],
    paddingTop:        Spacing[5],
    marginTop:         Spacing[2],
    borderTopWidth:    1,
    borderTopColor:    Colors.gray100,
    backgroundColor:   Colors.white,
  },
  sectionHead: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   Spacing[3],
  },
  sectionLabel: {
    fontSize:     FontSize.base,
    fontWeight:   '700',
    color:        Colors.textPrimary,
    marginBottom: Spacing[3],
  },
  charCount: {
    fontSize: FontSize.xs,
    color:    Colors.textTertiary,
  },
  captionInput: {
    borderWidth:      1.5,
    borderColor:      Colors.gray200,
    borderRadius:     Radius.lg,
    padding:          Spacing[4],
    fontSize:         FontSize.base,
    color:            Colors.textPrimary,
    minHeight:        100,
    backgroundColor:  Colors.white,
  },

  // Product card
  productCard: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.gray200,
    borderRadius: Radius.lg, padding: Spacing[3], gap: Spacing[3],
  },
  productIcon: {
    width: 44, height: 44, borderRadius: Radius.md,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  productIconInner: {
    width: 22, height: 22, borderRadius: Radius.sm,
    borderWidth: 2, borderColor: Colors.primary,
  },
  productMeta: { flex: 1 },
  productName: { fontSize: FontSize.base, fontWeight: '700', color: Colors.textPrimary, marginBottom: 3 },
  productPrice:{ fontSize: FontSize.sm, color: Colors.textSecondary },
  productRemove: { padding: Spacing[2] },
  productRemoveText: { fontSize: 20, color: Colors.textTertiary, lineHeight: 22 },
  productEmpty: {
    borderWidth: 1.5, borderColor: Colors.gray200, borderStyle: 'dashed',
    borderRadius: Radius.lg, padding: Spacing[4], alignItems: 'center',
  },
  productEmptyText: { fontSize: FontSize.sm, color: Colors.textTertiary, fontWeight: '500' },

  // Field inputs
  fieldLabel: {
    fontSize: FontSize.sm, fontWeight: '600',
    color: Colors.textSecondary, marginBottom: Spacing[2], marginTop: Spacing[3],
  },
  fieldInput: {
    borderWidth: 1.5, borderColor: Colors.gray200,
    borderRadius: Radius.lg, paddingHorizontal: Spacing[4],
    height: 48, fontSize: FontSize.base, color: Colors.textPrimary,
    backgroundColor: Colors.white,
  },
  fieldRow: { flexDirection: 'row', gap: Spacing[3] },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing[2],
  },
  addHighlightBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
  },
  addHighlightText: {
    color: Colors.primary,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '800',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    marginBottom: Spacing[2],
  },
  highlightInput: {
    flex: 1,
  },
  removeHighlightBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100,
  },
  removeHighlightText: {
    color: Colors.textTertiary,
    fontSize: FontSize.base,
    lineHeight: 18,
    fontWeight: '800',
  },

  // Live form
  liveHint: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3],
    marginTop: Spacing[4], backgroundColor: Colors.primaryBg,
    borderRadius: Radius.lg, padding: Spacing[4],
  },
  liveHintEmoji: { fontSize: 18 },
  liveHintText:  { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
});
