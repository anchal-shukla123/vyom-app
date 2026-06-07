import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { accountService } from '@/services/accountService';
import { livestreamService } from '@/services/livestreamService';
import { AccountAddress } from '@/types/account.types';
import { LivestreamProduct } from '@/types/livestream.types';

interface BuyNowModalProps {
  visible: boolean;
  product: LivestreamProduct | null;
  sessionId: string;
  onClose: () => void;
  onSuccess: (orderId: string) => void;
}

export function BuyNowModal({
  visible,
  product,
  sessionId,
  onClose,
  onSuccess,
}: BuyNowModalProps) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [addresses, setAddresses] = useState<AccountAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('default');
  const [submitting, setSubmitting] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const translateY = useRef(new Animated.Value(420)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 70,
        friction: 10,
      }).start();

      if (!addresses.length) {
        setLoadingAddresses(true);
        accountService.getAddresses()
          .then((data) => {
            const nextAddresses = data.addresses ?? [];
            setAddresses(nextAddresses);
            const preferred = nextAddresses.find((address) => address.isDefault)?.id ?? nextAddresses[0]?.id ?? 'default';
            setSelectedAddressId(preferred);
          })
          .catch(() => {
            setAddresses([]);
            setSelectedAddressId('default');
          })
          .finally(() => setLoadingAddresses(false));
      }
    } else {
      Animated.timing(translateY, {
        toValue: 420,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }
  }, [addresses.length, translateY, visible]);

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.sizes?.[0] ?? '');
    setSelectedColor(product.colors?.[0] ?? '');
  }, [product]);

  const selectedAddress = useMemo(
    () => addresses.find((address) => address.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId],
  );

  const placeOrder = async () => {
    if (!product) return;
    if (product.stock <= 0) return;

    if (product.sizes?.length && !selectedSize) {
      Alert.alert('Select size', 'Choose a size before placing the order.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await livestreamService.placeLiveOrder({
        sessionId,
        productId: product.id,
        quantity: 1,
        size: selectedSize || undefined,
        color: selectedColor || undefined,
        addressId: selectedAddressId || undefined,
      });
      onSuccess(result.orderId);
    } catch (error: any) {
      Alert.alert('Order failed', error?.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!product) return null;

  return (
    <Modal animationType="none" onRequestClose={onClose} transparent visible={visible}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={styles.backdrop} />
      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Quick checkout</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.close}>Close</Text>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.summary}>
            <Text style={styles.productName}>{product.name}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.salePrice}>INR {product.discountedPrice.toLocaleString('en-IN')}</Text>
              {product.originalPrice > product.discountedPrice ? (
                <Text style={styles.originalPrice}>INR {product.originalPrice.toLocaleString('en-IN')}</Text>
              ) : null}
            </View>
            <Text style={styles.subtle}>Live deal. Cash on delivery supported.</Text>
          </View>

          {product.sizes?.length ? (
            <SelectorRow
              label="Size"
              value={selectedSize}
              options={product.sizes}
              onSelect={setSelectedSize}
            />
          ) : null}

          {product.colors?.length ? (
            <SelectorRow
              label="Color"
              value={selectedColor}
              options={product.colors}
              onSelect={setSelectedColor}
            />
          ) : null}

          <View style={styles.addressBlock}>
            <Text style={styles.sectionLabel}>Delivery address</Text>
            {loadingAddresses ? (
              <ActivityIndicator color="#FF2D55" />
            ) : addresses.length ? (
              addresses.map((address) => (
                <TouchableOpacity
                  key={address.id}
                  activeOpacity={0.85}
                  onPress={() => setSelectedAddressId(address.id)}
                  style={[
                    styles.addressCard,
                    selectedAddressId === address.id && styles.addressCardActive,
                  ]}
                >
                  <Text style={styles.addressTitle}>
                    {address.label}
                    {address.isDefault ? ' - Default' : ''}
                  </Text>
                  <Text style={styles.addressText} numberOfLines={3}>
                    {[address.line1, address.line2, address.city, address.state, address.postalCode]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.subtle}>No saved address found. Add one from your account to order live.</Text>
            )}
          </View>

          {selectedAddress ? (
            <Text style={styles.subtle}>Delivering to {selectedAddress.line1}</Text>
          ) : null}
        </ScrollView>

        <TouchableOpacity
          activeOpacity={0.86}
          disabled={submitting || product.stock <= 0 || !addresses.length}
          onPress={placeOrder}
          style={[styles.cta, (submitting || product.stock <= 0) && styles.ctaDisabled]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.ctaText}>
              Place order - INR {product.discountedPrice.toLocaleString('en-IN')}
            </Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

function SelectorRow({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.selectorBlock}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <View style={styles.optionRow}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            activeOpacity={0.86}
            onPress={() => onSelect(option)}
            style={[styles.optionChip, value === option && styles.optionChipActive]}
          >
            <Text style={[styles.optionText, value === option && styles.optionTextActive]}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,4,8,0.62)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '76%',
    backgroundColor: '#160B12',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#341623',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#4A3742',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#F7F6F8',
    fontSize: 18,
    fontWeight: '900',
  },
  close: {
    color: '#B9B2BA',
    fontSize: 12,
    fontWeight: '900',
  },
  summary: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: 16,
  },
  productName: {
    color: '#F7F6F8',
    fontSize: 15,
    fontWeight: '800',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  salePrice: {
    color: '#FF6D8A',
    fontSize: 20,
    fontWeight: '900',
  },
  originalPrice: {
    color: '#8D8190',
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'line-through',
  },
  subtle: {
    color: '#BFB9C1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  selectorBlock: {
    marginBottom: 16,
  },
  sectionLabel: {
    color: '#CFC8CF',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#43313D',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  optionChipActive: {
    borderColor: '#FF4D6D',
    backgroundColor: 'rgba(255,77,109,0.15)',
  },
  optionText: {
    color: '#BFB9C1',
    fontSize: 13,
    fontWeight: '700',
  },
  optionTextActive: {
    color: '#FF8AA0',
  },
  addressBlock: {
    marginBottom: 18,
  },
  addressCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3E2B35',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 12,
    marginBottom: 10,
  },
  addressCardActive: {
    borderColor: '#FF4D6D',
    backgroundColor: 'rgba(255,77,109,0.09)',
  },
  addressTitle: {
    color: '#F7F6F8',
    fontSize: 13,
    fontWeight: '800',
  },
  addressText: {
    color: '#C6C0C8',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: 4,
  },
  cta: {
    marginTop: 10,
    borderRadius: 16,
    backgroundColor: '#FF2D55',
    paddingVertical: 16,
    alignItems: 'center',
  },
  ctaDisabled: {
    opacity: 0.5,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
});
