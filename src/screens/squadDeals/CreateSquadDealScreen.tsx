import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { sellerDashboardService } from '@/services/sellerDashboardService';
import { useSquadDealsStore } from '@/store/squadDealsStore';
import type { SellerProduct } from '@/types/sellerDashboard.types';

const formatPrice = (value: number) =>
  `Rs ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function CreateSquadDealScreen() {
  const router = useRouter();
  const createDeal = useSquadDealsStore((state) => state.createDeal);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [targetParticipants, setTargetParticipants] = useState('6');
  const [minParticipants, setMinParticipants] = useState('2');
  const [durationHours, setDurationHours] = useState('48');
  const [radiusKm, setRadiusKm] = useState('25');

  useEffect(() => {
    let active = true;
    sellerDashboardService.getDashboard()
      .then((dashboard) => {
        if (!active) return;
        const activeProducts = dashboard.products.filter((product) => product.status === 'active' && product.stock > 0);
        setProducts(activeProducts);
        setSelectedProductId(activeProducts[0]?.id ?? '');
      })
      .catch((err: any) => Alert.alert('Products unavailable', err?.message ?? 'Unable to load seller products.'))
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  useEffect(() => {
    if (!selectedProduct) return;
    setTitle((current) => current || `${selectedProduct.name} Squad Deal`);
    setDealPrice((current) => current || String(Math.max(1, Math.round(selectedProduct.price * 0.85))));
  }, [selectedProduct]);

  const submit = async () => {
    if (!selectedProduct) {
      Alert.alert('Select product', 'Choose a product before creating the deal.');
      return;
    }
    const price = Number(dealPrice);
    const target = Number.parseInt(targetParticipants, 10);
    const min = Number.parseInt(minParticipants, 10);
    const hours = Number.parseInt(durationHours, 10);
    const radius = Number(radiusKm);

    if (!title.trim() || !Number.isFinite(price) || price <= 0 || price >= selectedProduct.price) {
      Alert.alert('Check pricing', 'Enter a title and a deal price lower than the original price.');
      return;
    }
    if (!Number.isFinite(target) || target < 2 || target > selectedProduct.stock || min < 1 || min > target) {
      Alert.alert('Check participants', 'Target must fit available stock and be at least two buyers.');
      return;
    }
    if (!Number.isFinite(hours) || hours < 1) {
      Alert.alert('Check duration', 'Duration must be at least one hour.');
      return;
    }

    setSaving(true);
    try {
      const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      const deal = await createDeal({
        productId: selectedProduct.id,
        title: title.trim(),
        description: description.trim(),
        category: selectedProduct.category,
        originalPrice: selectedProduct.price,
        dealPrice: price,
        targetParticipants: target,
        minParticipants: min,
        expiresAt,
        coverImage: selectedProduct.imageUrl ?? undefined,
        radiusKm: Number.isFinite(radius) ? radius : 25,
      });
      router.replace({ pathname: '/squad-deal/[id]', params: { id: deal.id } });
    } catch (err: any) {
      Alert.alert('Create failed', err?.message ?? 'Unable to create squad deal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>{'<'}</Text>
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>Seller tool</Text>
          <Text style={styles.title}>Create Squad Deal</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Product</Text>
        {loadingProducts ? <ActivityIndicator color={Colors.primary} /> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>
            {products.map((product) => {
              const selected = product.id === selectedProductId;
              return (
                <TouchableOpacity
                  key={product.id}
                  style={[styles.productCard, selected && styles.productCardActive]}
                  onPress={() => setSelectedProductId(product.id)}
                >
                  {product.imageUrl ? <Image source={{ uri: product.imageUrl }} style={styles.productImage} /> : <View style={styles.productImage} />}
                  <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
                  <Text style={styles.productMeta}>{formatPrice(product.price)} · {product.stock} left</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <Field label="Title" value={title} onChangeText={setTitle} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline />
        <View style={styles.grid}>
          <Field label="Deal price" value={dealPrice} onChangeText={setDealPrice} keyboardType="number-pad" />
          <Field label="Target buyers" value={targetParticipants} onChangeText={setTargetParticipants} keyboardType="number-pad" />
          <Field label="Minimum buyers" value={minParticipants} onChangeText={setMinParticipants} keyboardType="number-pad" />
          <Field label="Duration hours" value={durationHours} onChangeText={setDurationHours} keyboardType="number-pad" />
          <Field label="Radius km" value={radiusKm} onChangeText={setRadiusKm} keyboardType="number-pad" />
        </View>

        <TouchableOpacity style={[styles.submit, saving && styles.disabled]} onPress={submit} disabled={saving}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Create deal</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'number-pad';
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[styles.input, multiline && styles.inputTall]}
        placeholderTextColor={Colors.textTertiary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[4] },
  backButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  backText: { color: Colors.textPrimary, fontSize: 24, fontWeight: '900', marginTop: -3 },
  headerCopy: { flex: 1 },
  kicker: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  title: { color: Colors.textPrimary, fontSize: FontSize.xl, fontWeight: '900' },
  scroll: { padding: Spacing[4], paddingBottom: 90, gap: Spacing[4] },
  sectionTitle: { color: Colors.textPrimary, fontSize: FontSize.base, fontWeight: '900' },
  productRow: { gap: Spacing[3], paddingVertical: Spacing[1] },
  productCard: { width: 160, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white, padding: Spacing[3], gap: Spacing[2] },
  productCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  productImage: { width: '100%', height: 96, borderRadius: Radius.md, backgroundColor: Colors.gray100 },
  productName: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  productMeta: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '800' },
  grid: { gap: Spacing[3] },
  field: { gap: Spacing[1] },
  label: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  input: { minHeight: 50, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white, paddingHorizontal: Spacing[3], color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '800' },
  inputTall: { minHeight: 110, textAlignVertical: 'top', paddingTop: Spacing[3] },
  submit: { minHeight: 54, borderRadius: Radius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: Spacing[2] },
  submitText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900' },
  disabled: { opacity: 0.62 },
});
