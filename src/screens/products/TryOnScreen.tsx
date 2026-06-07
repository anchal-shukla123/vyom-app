import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path, SvgUri } from 'react-native-svg';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { showToast } from '@/components/common/Toast';
import { productService } from '@/services/productService';
import { useIsLoggedIn } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import { Product, TryOnSession } from '@/types/product.types';
import { prepareImageForUpload } from '@/utils/mediaUpload';
import { isTryOnEligibleProduct } from '@/utils/tryOn';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PREVIEW_WIDTH = SCREEN_WIDTH - Spacing[4] * 2;
const PREVIEW_HEIGHT = Math.min(PREVIEW_WIDTH * 1.25, 520);

const formatPrice = (price: number) =>
  `Rs ${Number(price ?? 0).toLocaleString('en-IN')}`;

const CameraIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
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

const GalleryIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Path
      d="M5 5h14a2 2 0 0 1 2 2v12H3V7a2 2 0 0 1 2-2Zm1 13 4.5-5 3.2 3.5 1.8-2 3.5 3.5M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
      fill="none"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SparkIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Path
      d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Zm6 11 1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1 1-2.6Z"
      fill={color}
    />
  </Svg>
);

type SelectedImage = {
  uri: string;
  width?: number;
  height?: number;
  isRemote?: boolean;
};

const isSvgImageUri = (uri?: string | null) => {
  if (!uri) return false;
  const cleanUri = uri.split('?')[0].toLowerCase();
  return cleanUri.endsWith('.svg') || uri.toLowerCase().startsWith('data:image/svg+xml');
};

const RemoteTryOnImage = ({
  uri,
  style,
}: {
  uri: string;
  style: any;
}) => {
  if (Platform.OS === 'web' || !isSvgImageUri(uri)) {
    return <Image source={{ uri }} style={style} resizeMode="cover" />;
  }

  return <SvgUri uri={uri} width="100%" height="100%" style={style} />;
};

interface Props {
  productId: string;
}

export default function TryOnScreen({ productId }: Props) {
  const router = useRouter();
  const appTheme = useAppTheme();
  const isLoggedIn = useIsLoggedIn();
  const [product, setProduct] = useState<Product | null>(null);
  const [sessions, setSessions] = useState<TryOnSession[]>([]);
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [generatedImageUri, setGeneratedImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      router.replace('/login');
    }
  }, [isLoggedIn, router]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    Promise.all([
      productService.getProduct(productId),
      productService.getTryOnSessions(productId).catch(() => ({ sessions: [] })),
    ])
      .then(([productData, sessionData]) => {
        if (!alive) return;
        setProduct(productData.product);
        setSessions(sessionData.sessions ?? []);
        const latest = sessionData.sessions?.[0];
        if (latest) {
          setSelectedImage({ uri: latest.customer_image_url, isRemote: true });
          setGeneratedImageUri(latest.preview_image_url ?? latest.customer_image_url);
        }
      })
      .catch((err) => {
        if (alive) setError(err.message ?? 'Unable to open try-on.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [productId]);

  const productImage = product?.images?.[0] ?? null;
  const eligible = product
    ? (product.try_on_enabled ?? isTryOnEligibleProduct(product))
    : false;
  const canGenerate = Boolean(eligible && selectedImage && !selectedImage.isRemote && !saving);
  const hasSavedPreview = Boolean(generatedImageUri && selectedImage?.isRemote);

  const pickImage = async (source: 'camera' | 'gallery') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission needed', `Please allow ${source === 'camera' ? 'camera' : 'photo'} access.`);
      return;
    }

    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          allowsEditing: false,
          mediaTypes: 'images',
          quality: 0.9,
        })
      : await ImagePicker.launchImageLibraryAsync({
          allowsEditing: false,
          mediaTypes: 'images',
          quality: 0.9,
        });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setSelectedImage({
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      isRemote: false,
    });
    setGeneratedImageUri(null);
  };

  const saveTryOn = async () => {
    if (!product || !selectedImage || saving) return;
    if (selectedImage.isRemote) {
      showToast('Choose a new photo to generate another preview.', 'info');
      return;
    }

    setSaving(true);
    try {
      const prepared = await prepareImageForUpload(selectedImage.uri, {
        width: selectedImage.width,
        height: selectedImage.height,
        maxDimension: 1400,
        quality: 0.78,
      });
      const data = await productService.createTryOnSession(product.id, {
        imageBase64: prepared.base64,
        mimeType: prepared.mimeType,
      });

      setSessions((prev) => [data.session, ...prev.filter((item) => item.id !== data.session.id)]);
      setSelectedImage({ uri: data.session.customer_image_url, isRemote: true });
      setGeneratedImageUri(data.session.preview_image_url ?? data.session.customer_image_url);
      showToast('Try-on preview generated');
    } catch (err: any) {
      showToast(err?.message || 'Unable to generate try-on', 'error');
    } finally {
      setSaving(false);
    }
  };

  const applySession = (session: TryOnSession) => {
    setSelectedImage({ uri: session.customer_image_url, isRemote: true });
    setGeneratedImageUri(session.preview_image_url ?? session.customer_image_url);
  };

  if (!isLoggedIn) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: appTheme.colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[styles.helperText, { color: appTheme.colors.subtle }]}>Redirecting to login</Text>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: appTheme.colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[styles.helperText, { color: appTheme.colors.subtle }]}>Loading try-on</Text>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: appTheme.colors.background }]}>
        <Text style={[styles.errorTitle, { color: appTheme.colors.text }]}>{error ?? 'Product not found.'}</Text>
        <Pressable style={styles.darkBtn} onPress={() => router.back()}>
          <Text style={styles.darkBtnText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <View style={[styles.topBar, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()}>
          <Text style={[styles.iconText, { color: appTheme.colors.text }]}>{'<'}</Text>
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>Virtual Try-On</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.productStrip, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
          {productImage ? (
            <Image source={{ uri: productImage }} style={styles.productThumb} resizeMode="contain" />
          ) : (
            <View style={[styles.productThumbPlaceholder, { backgroundColor: appTheme.colors.primarySoft }]}>
              <Text style={styles.productThumbText}>Vyom</Text>
            </View>
          )}
          <View style={styles.productMeta}>
            <Text style={styles.productCategory} numberOfLines={1}>
              {product.category ?? 'Product'}
            </Text>
            <Text style={[styles.productName, { color: appTheme.colors.text }]} numberOfLines={2}>{product.name}</Text>
            <Text style={[styles.productPrice, { color: appTheme.colors.muted }]}>{formatPrice(product.price)}</Text>
          </View>
        </View>

        {!eligible ? (
          <View style={[styles.unavailableCard, { backgroundColor: appTheme.colors.surface }]}>
            <Text style={styles.unavailableTitle}>Try-on unavailable</Text>
            <Text style={[styles.unavailableText, { color: appTheme.colors.muted }]}>This product is not in a clothing or accessory category.</Text>
          </View>
        ) : null}

        <View style={[styles.preview, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border }]}>
          {!generatedImageUri && !selectedImage ? (
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFillObject}>
              <Circle cx="50%" cy="42%" r={112} fill={appTheme.colors.primarySoft} />
            </Svg>
          ) : null}

          {generatedImageUri ? (
            <RemoteTryOnImage uri={generatedImageUri} style={styles.customerImage} />
          ) : selectedImage ? (
            <View style={styles.pendingPreview}>
              <RemoteTryOnImage uri={selectedImage.uri} style={styles.customerImage} />
              <View style={[styles.pendingBadge, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
                <SparkIcon />
                <Text style={styles.pendingBadgeText}>Ready to generate</Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyPreview}>
              <CameraIcon color={Colors.primary} />
              <Text style={styles.emptyPreviewText}>Add your photo</Text>
            </View>
          )}

          {saving ? (
            <View style={styles.generatingOverlay}>
              <ActivityIndicator color={Colors.white} />
              <Text style={styles.generatingTitle}>Creating try-on</Text>
              <Text style={styles.generatingText}>Keeping the product details intact</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.sourceRow}>
          <Pressable
            style={[styles.sourceButton, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }, (!eligible || saving) && styles.disabledButton]}
            disabled={!eligible || saving}
            onPress={() => pickImage('camera')}
          >
            <CameraIcon color={Colors.primary} />
            <Text style={styles.sourceButtonText}>Camera</Text>
          </Pressable>
          <Pressable
            style={[styles.sourceButton, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }, (!eligible || saving) && styles.disabledButton]}
            disabled={!eligible || saving}
            onPress={() => pickImage('gallery')}
          >
            <GalleryIcon color={Colors.primary} />
            <Text style={styles.sourceButtonText}>Gallery</Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.saveButton,
            !canGenerate && styles.saveButtonDisabled,
          ]}
          disabled={!canGenerate}
          onPress={saveTryOn}
        >
          {saving ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>
              {hasSavedPreview ? 'Preview Saved' : selectedImage ? 'Generate Preview' : 'Choose a Photo'}
            </Text>
          )}
        </Pressable>

        {sessions.length ? (
          <View style={styles.historyBlock}>
            <Text style={[styles.historyTitle, { color: appTheme.colors.text }]}>Saved previews</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.historyRow}>
              {sessions.map((session) => (
                <Pressable
                  key={session.id}
                  style={[
                    styles.historyItem,
                    { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.input },
                    generatedImageUri === session.preview_image_url && styles.historyItemActive,
                  ]}
                  onPress={() => applySession(session)}
                >
                  <RemoteTryOnImage
                    uri={session.preview_image_url ?? session.customer_image_url}
                    style={styles.historyImage}
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>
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
    color: Colors.primary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  scroll: {
    padding: Spacing[4],
    paddingBottom: Spacing[8],
    gap: Spacing[4],
  },
  productStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    ...Shadow.sm,
  },
  productThumb: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryBg,
  },
  productThumbPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
  },
  productThumbText: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  productMeta: {
    flex: 1,
    gap: 4,
  },
  productCategory: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  productName: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    lineHeight: 21,
  },
  productPrice: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  unavailableCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    gap: Spacing[2],
  },
  unavailableTitle: {
    color: Colors.error,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  unavailableText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  preview: {
    width: PREVIEW_WIDTH,
    height: PREVIEW_HEIGHT,
    alignSelf: 'center',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  customerImage: {
    width: '100%',
    height: '100%',
  },
  pendingPreview: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  pendingBadge: {
    position: 'absolute',
    left: Spacing[3],
    right: Spacing[3],
    bottom: Spacing[3],
    minHeight: 42,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing[2],
    paddingHorizontal: Spacing[3],
  },
  pendingBadgeText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  emptyPreviewText: {
    color: Colors.primaryDark,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  overlayImage: {
    position: 'absolute',
    left: PREVIEW_WIDTH * 0.2,
    top: PREVIEW_HEIGHT * 0.25,
    width: PREVIEW_WIDTH * 0.6,
    height: PREVIEW_HEIGHT * 0.48,
  },
  sourceRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  sourceButton: {
    flex: 1,
    height: 50,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing[2],
  },
  sourceButtonText: {
    color: Colors.primaryDark,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  disabledButton: {
    opacity: 0.55,
  },
  generatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,15,26,0.66)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    padding: Spacing[5],
  },
  generatingTitle: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  generatingText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: FontSize.xs,
    fontWeight: '800',
    textAlign: 'center',
  },
  controls: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    gap: Spacing[2],
  },
  controlRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  controlButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: 4,
  },
  controlText: {
    color: Colors.primaryDark,
    fontSize: FontSize.xs,
    fontWeight: '900',
    textAlign: 'center',
  },
  saveButton: {
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  historyBlock: {
    gap: Spacing[3],
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  historyRow: {
    gap: Spacing[2],
  },
  historyItem: {
    width: 72,
    height: 88,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  historyItemActive: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  historyImage: {
    width: '100%',
    height: '100%',
  },
});
