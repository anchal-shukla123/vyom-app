import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CameraView } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { visualSearchService } from '@/services/visualSearchService';
import { Product } from '@/types/product.types';
import { useAppTheme } from '@/store/themeStore';

type Props = {
  initialImageUri?: string | null;
  excludeProductId?: string | null;
  title?: string;
};

const SearchIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Circle cx={10.5} cy={10.5} r={6.5} fill="none" stroke={color} strokeWidth={2.2} />
    <Path d="m16 16 4.5 4.5" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

const CameraIcon = ({ color = Colors.white }: { color?: string }) => (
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

const GalleryIcon = ({ color = Colors.primary }: { color?: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path d="M5 5h14v14H5z" fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
    <Path d="m7 17 4-5 3 3 2-2 2 4" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={9} cy={9} r={1.2} fill={color} />
  </Svg>
);

const formatPrice = (price: number) =>
  `Rs ${Number(price ?? 0).toLocaleString('en-IN')}`;

const getProductImage = (product: Product) => product.images?.find(Boolean) ?? null;

const compressImage = async (uri: string) => {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 1100 } }],
    { compress: 0.78, format: ImageManipulator.SaveFormat.JPEG }
  );
  return result.uri;
};

const downloadRemoteImage = async (uri: string) => {
  if (!/^https?:\/\//i.test(uri)) return uri;
  const cacheDirectory = FileSystem.cacheDirectory || '';
  const fileUri = `${cacheDirectory}visual-search-${Date.now()}.jpg`;
  const result = await FileSystem.downloadAsync(uri, fileUri);
  return result.uri;
};

export default function VisualSearchScreen({ initialImageUri = null, excludeProductId = null, title = 'Search By Image' }: Props) {
  const router = useRouter();
  const appTheme = useAppTheme();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const canSearch = Boolean(imageUri && !searching && !preparing);
  const helper = useMemo(() => {
    if (error) return error;
    if (hasSearched && !products.length) return 'No Similar Products Found';
    if (imageUri) return 'Preview ready';
    return 'Use a clear product photo for best matches';
  }, [error, hasSearched, imageUri, products.length]);

  const prepareImage = useCallback(async (uri: string) => {
    setPreparing(true);
    setError(null);
    try {
      const localUri = await downloadRemoteImage(uri);
      const compressed = await compressImage(localUri);
      setImageUri(compressed);
      setProducts([]);
      setHasSearched(false);
      return compressed;
    } catch (err: any) {
      setError(err?.message || 'Unable to prepare image.');
      return null;
    } finally {
      setPreparing(false);
    }
  }, []);

  useEffect(() => {
    if (initialImageUri) {
      prepareImage(initialImageUri).then((prepared) => {
        if (prepared) {
          setTimeout(() => search(prepared), 0);
        }
      });
    }
  }, [initialImageUri, prepareImage]);

  const pickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Gallery permission is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      await prepareImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    if (Platform.OS === 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Camera permission is required.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        await prepareImage(result.assets[0].uri);
      }
      return;
    }

    const permission = await Camera.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Camera permission is required.');
      return;
    }

    setCameraOpen(true);
  };

  const capturePhoto = async () => {
    if (capturing) return;
    setCapturing(true);
    setError(null);

    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8, skipProcessing: false });
      if (photo?.uri) {
        setCameraOpen(false);
        await prepareImage(photo.uri);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to capture photo.');
    } finally {
      setCapturing(false);
    }
  };

  const search = async (uri = imageUri) => {
    if (!uri || searching) return;
    setSearching(true);
    setError(null);
    setHasSearched(true);
    try {
      const data = await visualSearchService.searchByImage(uri, { excludeProductId });
      setProducts(data.products);
    } catch (err: any) {
      setProducts([]);
      setError(err?.message || 'Visual search unavailable');
    } finally {
      setSearching(false);
    }
  };

  const openProduct = (productId: string) => {
    router.push({ pathname: '/product/[productId]', params: { productId } });
  };

  if (cameraOpen) {
    return (
      <SafeAreaView style={styles.cameraSafe} edges={['top', 'bottom']}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        <View style={styles.cameraTopBar}>
          <Pressable style={styles.cameraClose} onPress={() => setCameraOpen(false)}>
            <Text style={styles.cameraCloseText}>{'<'}</Text>
          </Pressable>
          <Text style={styles.cameraTitle}>Take Photo</Text>
          <View style={styles.cameraClose} />
        </View>
        <View style={styles.cameraControls}>
          <Pressable
            style={[styles.captureButton, capturing && styles.searchButtonDisabled]}
            disabled={capturing}
            onPress={capturePhoto}
          >
            {capturing ? <ActivityIndicator color={Colors.ink} /> : <View style={styles.captureInner} />}
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <View style={[styles.topBar, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={[styles.backText, { color: appTheme.colors.text }]}>{'<'}</Text>
        </Pressable>
        <Text style={[styles.title, { color: appTheme.colors.text }]}>{title}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.preview, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border }]}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" />
          ) : (
            <View style={styles.emptyPreview}>
              <SearchIcon />
              <Text style={[styles.previewText, { color: appTheme.colors.muted }]}>Select or capture a product image</Text>
            </View>
          )}
          {(preparing || searching) ? (
            <View style={styles.previewOverlay}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : null}
        </View>

        <Text style={[styles.helper, error ? styles.errorText : { color: appTheme.colors.muted }]}>{helper}</Text>

        <View style={styles.actionRow}>
          <Pressable style={[styles.primaryAction, { backgroundColor: Colors.primary }]} onPress={takePhoto}>
            <CameraIcon />
            <Text style={styles.primaryActionText}>Take Photo</Text>
          </Pressable>
          <Pressable style={[styles.secondaryAction, { borderColor: Colors.primaryBorder, backgroundColor: appTheme.colors.surface }]} onPress={pickFromGallery}>
            <GalleryIcon />
            <Text style={styles.secondaryActionText}>Choose From Gallery</Text>
          </Pressable>
        </View>

        <Pressable
          style={[styles.searchButton, !canSearch && styles.searchButtonDisabled]}
          disabled={!canSearch}
          onPress={() => search()}
        >
          {searching ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.searchButtonText}>Find Similar Products</Text>}
        </Pressable>

        {products.length ? (
          <View style={styles.results}>
            <Text style={[styles.resultTitle, { color: appTheme.colors.text }]}>Visual Matches</Text>
            {products.map((product) => (
              <Pressable
                key={product.id}
                style={[styles.resultCard, { backgroundColor: appTheme.colors.raised, borderColor: appTheme.colors.border }]}
                onPress={() => openProduct(product.id)}
              >
                {getProductImage(product) ? (
                  <CachedImage source={{ uri: getProductImage(product)! }} style={styles.resultImage} contentFit="cover" />
                ) : (
                  <View style={[styles.resultImage, styles.resultPlaceholder]}>
                    <Text style={styles.resultPlaceholderText}>Vyom</Text>
                  </View>
                )}
                <View style={styles.resultCopy}>
                  <Text style={[styles.productName, { color: appTheme.colors.text }]} numberOfLines={2}>{product.name}</Text>
                  <Text style={[styles.productPrice, { color: appTheme.colors.muted }]}>{formatPrice(product.price)}</Text>
                </View>
                <View style={styles.matchBadge}>
                  <Text style={styles.matchText}>{product.matchPercent ?? 0}%</Text>
                  <Text style={styles.matchLabel}>Match</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  cameraSafe: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  cameraTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[3],
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  cameraClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cameraCloseText: { color: Colors.white, fontSize: 34, lineHeight: 36 },
  cameraTitle: { flex: 1, color: Colors.white, textAlign: 'center', fontSize: FontSize.base, fontWeight: '900' },
  cameraControls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing[8],
    alignItems: 'center',
  },
  captureButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  captureInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: Colors.white, borderWidth: 2, borderColor: Colors.ink },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingHorizontal: Spacing[3],
  },
  backBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 36 },
  title: { flex: 1, textAlign: 'center', fontSize: FontSize.base, fontWeight: '900' },
  scroll: { padding: Spacing[4], paddingBottom: Spacing[10], gap: Spacing[4] },
  preview: {
    height: 300,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  previewImage: { width: '100%', height: '100%' },
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing[3] },
  previewText: { fontSize: FontSize.sm, fontWeight: '800' },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.62)',
  },
  helper: { textAlign: 'center', fontSize: FontSize.sm, fontWeight: '800' },
  errorText: { color: Colors.error },
  actionRow: { flexDirection: 'row', gap: Spacing[3] },
  primaryAction: {
    flex: 1,
    minHeight: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing[2],
  },
  primaryActionText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900' },
  secondaryAction: {
    flex: 1,
    minHeight: 52,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing[2],
  },
  secondaryActionText: { color: Colors.primaryDark, fontSize: FontSize.sm, fontWeight: '900' },
  searchButton: {
    height: 54,
    borderRadius: Radius.full,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonDisabled: { opacity: 0.45 },
  searchButtonText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900', textTransform: 'uppercase' },
  results: { gap: Spacing[3], marginTop: Spacing[2] },
  resultTitle: { fontSize: FontSize.lg, fontWeight: '900' },
  resultCard: {
    minHeight: 96,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[3],
    gap: Spacing[3],
  },
  resultImage: { width: 74, height: 74, borderRadius: Radius.sm, backgroundColor: Colors.gray100 },
  resultPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  resultPlaceholderText: { color: Colors.primary, fontWeight: '900' },
  resultCopy: { flex: 1, minWidth: 0, gap: 6 },
  productName: { fontSize: FontSize.base, fontWeight: '900', lineHeight: 20 },
  productPrice: { fontSize: FontSize.sm, fontWeight: '800' },
  matchBadge: {
    width: 68,
    minHeight: 54,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  matchText: { color: Colors.primaryDark, fontSize: FontSize.base, fontWeight: '900' },
  matchLabel: { color: Colors.primaryDark, fontSize: FontSize.xs, fontWeight: '800' },
});
