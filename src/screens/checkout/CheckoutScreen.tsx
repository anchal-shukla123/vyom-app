import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  NativeModules,
  TurboModuleRegistry,
  View,
} from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { accountService } from '@/services/accountService';
import { cartService } from '@/services/cartService';
import { paymentService } from '@/services/paymentService';
import { useUser } from '@/store/authStore';
import { useBuyerLocation } from '@/hooks/useBuyerLocation';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import type { AccountAddress } from '@/types/account.types';
import type {
  CheckoutItemInput,
  CheckoutSummary,
  PaymentMethod,
  PlaceOrderResponse,
  SavedPaymentMethod,
} from '@/types/payment.types';

const formatPrice = (value: number | string | null | undefined) =>
  `Rs ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const formatPercent = (value: number | null | undefined) =>
  `${Number(((value ?? 0) * 100).toFixed(2)).toLocaleString('en-IN')}%`;

const formatDistance = (value: number | null) =>
  value === null ? 'Distance unavailable' : `${value.toLocaleString('en-IN', { maximumFractionDigits: 1 })} km`;

type RazorpayNativeModule = {
  open?: (options: Record<string, unknown>) => void;
};

const RAZORPAY_UNAVAILABLE_MESSAGE =
  'Razorpay is not available in this app build. Install a development/production build that includes react-native-razorpay, then try again.';

const getRazorpayNativeModule = () => {
  try {
    const nativeModules = NativeModules as typeof NativeModules & {
      RNRazorpayCheckout?: RazorpayNativeModule | null;
    };
    const turboRegistry = TurboModuleRegistry as unknown as {
      get?: (name: string) => RazorpayNativeModule | null;
    };

    return nativeModules.RNRazorpayCheckout ?? turboRegistry.get?.('RNRazorpayCheckout') ?? null;
  } catch {
    return null;
  }
};

const canOpenRazorpayCheckout = () =>
  typeof RazorpayCheckout?.open === 'function'
  && typeof getRazorpayNativeModule()?.open === 'function';

const getPaymentErrorMessage = (err: any, fallback: string) => {
  const message = err?.description || err?.message || '';

  if (
    String(message).includes("Cannot read property 'open' of null")
    || String(message).includes('RNRazorpayCheckout')
  ) {
    return RAZORPAY_UNAVAILABLE_MESSAGE;
  }

  return message || fallback;
};

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
}> = [
  { id: 'upi', title: 'UPI', subtitle: 'Google Pay, PhonePe, Paytm and VPA' },
  { id: 'card', title: 'Card', subtitle: 'Credit, debit and RuPay cards' },
  { id: 'netbanking', title: 'Net banking', subtitle: 'All major Indian banks' },
  { id: 'cod', title: 'Cash on delivery', subtitle: 'Pay when your order arrives' },
];

const EMPTY_ADDRESS_FORM = {
  label: 'Home',
  recipient: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  isDefault: false,
};

interface CheckoutScreenProps {
  productId: string;
  initialQuantity?: number;
  initialItems?: CheckoutItemInput[];
}

const normalizeCheckoutItem = (item: CheckoutItemInput): CheckoutItemInput => ({
  productId: item.productId,
  quantity: Math.min(Math.max(Number(item.quantity) || 1, 1), 99),
  variant: item.variant ?? null,
});

export default function CheckoutScreen({ productId, initialQuantity = 1, initialItems }: CheckoutScreenProps) {
  const user = useUser();
  const { location: buyerLocation } = useBuyerLocation();
  const [checkoutItems, setCheckoutItems] = useState<CheckoutItemInput[]>(() => {
    if (initialItems?.length) return initialItems.map(normalizeCheckoutItem);
    return productId ? [normalizeCheckoutItem({ productId, quantity: initialQuantity })] : [];
  });
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [addresses, setAddresses] = useState<AccountAddress[]>([]);
  const [savedMethods, setSavedMethods] = useState<SavedPaymentMethod[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponApplying, setCouponApplying] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [checkoutDataLoading, setCheckoutDataLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!checkoutItems.length) {
      setError('Product not found for checkout.');
      setSummaryLoading(false);
      return () => {
        active = false;
      };
    }

    setSummaryLoading(true);
    setError(null);
    paymentService.getCheckoutSummary(checkoutItems, appliedCoupon || undefined, selectedAddressId || undefined)
      .then((nextSummary) => {
        if (active) setSummary(nextSummary);
      })
      .catch((err: any) => {
        if (!active) return;
        const message = err?.message ?? 'Unable to load checkout.';
        if (appliedCoupon) {
          setCouponError(message);
          setAppliedCoupon('');
        } else {
          setError(message);
        }
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedCoupon, buyerLocation?.latitude, buyerLocation?.longitude, checkoutItems, selectedAddressId]);

  useEffect(() => {
    let active = true;

    if (!checkoutItems.length) {
      setCheckoutDataLoading(false);
      return () => {
        active = false;
      };
    }

    setCheckoutDataLoading(true);
    Promise.all([
      accountService.getAddresses().catch(() => ({ addresses: [] })),
      paymentService.getSavedMethods(),
    ])
      .then(([addressData, methods]) => {
        if (!active) return;
        const nextAddresses = addressData.addresses ?? [];
        setAddresses(nextAddresses);
        setSavedMethods(methods);
        setSelectedAddressId((current) => (
          current
          || nextAddresses.find((address) => address.isDefault)?.id
          || nextAddresses[0]?.id
          || ''
        ));
      })
      .finally(() => {
        if (active) setCheckoutDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [checkoutItems.length]);

  const loading = summaryLoading || checkoutDataLoading;

  const selectedAddress = addresses.find((address) => address.id === selectedAddressId) ?? null;
  const savedUpi = savedMethods.find((method) => method.type === 'upi' && method.vpa)?.vpa ?? null;
  const checkoutProductIds = useMemo(() => checkoutItems.map((item) => item.productId), [checkoutItems]);

  const applyCoupon = async () => {
    const nextCode = couponCode.trim().toUpperCase();
    if (!nextCode) {
      setCouponError('Enter a coupon code.');
      return;
    }
    if (!summary) return;

    setCouponApplying(true);
    setCouponError(null);
    try {
      await paymentService.validateCoupon(nextCode, summary.subtotal);
      setAppliedCoupon(nextCode);
      setCouponCode(nextCode);
    } catch (err: any) {
      setAppliedCoupon('');
      setCouponError(err?.message ?? 'Invalid coupon.');
    } finally {
      setCouponApplying(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon('');
    setCouponCode('');
    setCouponError(null);
  };

  const updateCheckoutQuantity = (productIdToUpdate: string, nextQuantity: number) => {
    setCheckoutItems((current) => current.map((item) => (
      item.productId === productIdToUpdate
        ? { ...item, quantity: Math.min(Math.max(nextQuantity, 1), 99) }
        : item
    )));
  };

  const openAddressForm = () => {
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      recipient: user?.name ?? '',
      phone: user?.mobile ?? '',
      isDefault: addresses.length === 0,
    });
    setAddressFormOpen(true);
  };

  const updateAddressField = (field: keyof typeof EMPTY_ADDRESS_FORM, value: string | boolean) => {
    setAddressForm((current) => ({ ...current, [field]: value }));
  };

  const saveAddress = async () => {
    const line1 = addressForm.line1.trim();
    if (!line1) {
      Alert.alert('Address needed', 'Enter the house, street, and locality before saving.');
      return;
    }

    setAddressSaving(true);
    try {
      const result = await accountService.saveAddress({
        label: addressForm.label.trim() || 'Home',
        recipient: addressForm.recipient.trim() || null,
        phone: addressForm.phone.trim() || null,
        line1,
        line2: addressForm.line2.trim() || null,
        city: addressForm.city.trim() || null,
        state: addressForm.state.trim() || null,
        postalCode: addressForm.postalCode.trim() || null,
        latitude: buyerLocation?.latitude ?? null,
        longitude: buyerLocation?.longitude ?? null,
        isDefault: addressForm.isDefault || addresses.length === 0,
      });
      const savedAddress = result.address as AccountAddress | undefined;

      if (savedAddress) {
        setAddresses((current) => {
          const withoutSaved = current.filter((address) => address.id !== savedAddress.id);
          const nextAddresses = savedAddress.isDefault
            ? withoutSaved.map((address) => ({ ...address, isDefault: false }))
            : withoutSaved;

          return [savedAddress, ...nextAddresses];
        });
        setSelectedAddressId(savedAddress.id);
      } else {
        const refreshed = await accountService.getAddresses();
        const nextAddresses = refreshed.addresses ?? [];
        setAddresses(nextAddresses);
        setSelectedAddressId(nextAddresses.find((address) => address.isDefault)?.id ?? nextAddresses[0]?.id ?? '');
      }

      setAddressFormOpen(false);
      setAddressForm(EMPTY_ADDRESS_FORM);
    } catch (err: any) {
      Alert.alert('Could not save address', err?.message ?? 'Please try again.');
    } finally {
      setAddressSaving(false);
    }
  };

  const startPayment = async () => {
    if (!summary || !checkoutItems.length) return;
    if (!selectedAddressId) {
      Alert.alert('Delivery address needed', 'Add or select a delivery address before payment.');
      return;
    }

    let orderData: PlaceOrderResponse | null = null;
    let razorpaySucceeded = false;

    if (paymentMethod !== 'cod' && !canOpenRazorpayCheckout()) {
      Alert.alert('Payment app unavailable', RAZORPAY_UNAVAILABLE_MESSAGE);
      return;
    }

    setPaying(true);
    try {
      orderData = await paymentService.placeOrder({
        items: checkoutItems,
        addressId: selectedAddressId,
        couponCode: appliedCoupon || undefined,
        paymentMethod,
      });

      if (paymentMethod === 'cod') {
        await cartService.clearCart(checkoutProductIds).catch(() => null);
        router.replace({
          pathname: '/order-confirmed',
          params: { orderId: orderData.orderId },
        });
        return;
      }

      if (!orderData.razorpayKeyId || !orderData.razorpayOrderId) {
        throw new Error('Payment gateway did not return a Razorpay order.');
      }

      if (!canOpenRazorpayCheckout()) {
        throw new Error(RAZORPAY_UNAVAILABLE_MESSAGE);
      }

      const response = await RazorpayCheckout.open({
        key: orderData.razorpayKeyId,
        order_id: orderData.razorpayOrderId,
        amount: Math.round(Number(orderData.amount) * 100),
        currency: orderData.currency || 'INR',
        name: 'Vyom',
        description: orderData.orderNumber,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.mobile,
          ...(paymentMethod === 'upi' && savedUpi ? { vpa: savedUpi } : {}),
        },
        theme: { color: Colors.primary },
        method: {
          upi: paymentMethod === 'upi',
          card: paymentMethod === 'card',
          netbanking: paymentMethod === 'netbanking',
          wallet: false,
        },
      });
      razorpaySucceeded = true;

      await paymentService.verifyPayment({
        orderId: orderData.orderId,
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
        method: paymentMethod,
        vpa: response.razorpay_vpa ?? null,
      });

      await cartService.clearCart(checkoutProductIds).catch(() => null);
      router.replace({
        pathname: '/order-confirmed',
        params: { orderId: orderData.orderId },
      });
    } catch (err: any) {
      if (orderData && !razorpaySucceeded && paymentMethod !== 'cod') {
        paymentService.cancelOrder(orderData.orderId, 'Payment not completed').catch(() => null);
      }

      const title = razorpaySucceeded ? 'Verification pending' : 'Payment failed';
      const fallback = razorpaySucceeded
        ? 'Payment was received but could not be verified just now. Check your orders in a moment.'
        : 'No amount was charged. Please try again.';
      Alert.alert(title, getPaymentErrorMessage(err, fallback));
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.centerText}>Loading checkout</Text>
      </SafeAreaView>
    );
  }

  if (error || !summary || !summary.items.length) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorTitle}>{error ?? 'Checkout is unavailable.'}</Text>
        <Pressable style={styles.primarySmall} onPress={() => router.back()}>
          <Text style={styles.primarySmallText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>{'<'}</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Checkout</Text>
          <Text style={styles.headerSub}>Secure Razorpay payment</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order summary</Text>
          <View style={styles.summaryItems}>
            {summary.items.map((item) => {
              const currentQuantity = checkoutItems.find((checkoutItem) => checkoutItem.productId === item.productId)?.quantity ?? item.quantity;

              return (
                <View key={item.productId} style={styles.itemRow}>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
                  ) : (
                    <View style={[styles.itemImage, styles.itemPlaceholder]}>
                      <Text style={styles.itemPlaceholderText}>V</Text>
                    </View>
                  )}
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.itemMeta}>{item.sellerName}</Text>
                    <Text style={styles.itemPrice}>{formatPrice(item.unitPrice)}</Text>
                  </View>
                  <View style={styles.stepper}>
                    <Pressable
                      style={[styles.stepperButton, currentQuantity <= 1 && styles.stepperButtonDisabled]}
                      onPress={() => updateCheckoutQuantity(item.productId, currentQuantity - 1)}
                      disabled={currentQuantity <= 1}
                    >
                      <Text style={styles.stepperText}>-</Text>
                    </Pressable>
                    <Text style={styles.quantityText}>{currentQuantity}</Text>
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() => updateCheckoutQuantity(item.productId, currentQuantity + 1)}
                    >
                      <Text style={styles.stepperText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, styles.sectionTitleCompact]}>Delivery address</Text>
            <Pressable style={styles.addAddressButton} onPress={openAddressForm}>
              <Text style={styles.addAddressText}>+ Add address</Text>
            </Pressable>
          </View>

          {addressFormOpen ? (
            <View style={styles.addressForm}>
              <View style={styles.formRow}>
                <TextInput
                  value={addressForm.label}
                  onChangeText={(value) => updateAddressField('label', value)}
                  placeholder="Label"
                  placeholderTextColor={Colors.textTertiary}
                  style={[styles.formInput, styles.formInputHalf]}
                />
                <TextInput
                  value={addressForm.recipient}
                  onChangeText={(value) => updateAddressField('recipient', value)}
                  placeholder="Recipient"
                  placeholderTextColor={Colors.textTertiary}
                  style={[styles.formInput, styles.formInputHalf]}
                />
              </View>
              <TextInput
                value={addressForm.phone}
                onChangeText={(value) => updateAddressField('phone', value)}
                placeholder="Phone"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
                style={styles.formInput}
              />
              <TextInput
                value={addressForm.line1}
                onChangeText={(value) => updateAddressField('line1', value)}
                placeholder="House, street, locality"
                placeholderTextColor={Colors.textTertiary}
                multiline
                style={[styles.formInput, styles.formInputMultiline]}
              />
              <TextInput
                value={addressForm.line2}
                onChangeText={(value) => updateAddressField('line2', value)}
                placeholder="Apartment, landmark (optional)"
                placeholderTextColor={Colors.textTertiary}
                style={styles.formInput}
              />
              <View style={styles.formRow}>
                <TextInput
                  value={addressForm.city}
                  onChangeText={(value) => updateAddressField('city', value)}
                  placeholder="City"
                  placeholderTextColor={Colors.textTertiary}
                  style={[styles.formInput, styles.formInputHalf]}
                />
                <TextInput
                  value={addressForm.state}
                  onChangeText={(value) => updateAddressField('state', value)}
                  placeholder="State"
                  placeholderTextColor={Colors.textTertiary}
                  style={[styles.formInput, styles.formInputHalf]}
                />
              </View>
              <TextInput
                value={addressForm.postalCode}
                onChangeText={(value) => updateAddressField('postalCode', value)}
                placeholder="Pincode"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="number-pad"
                style={styles.formInput}
              />
              <Pressable
                style={styles.defaultToggle}
                onPress={() => updateAddressField('isDefault', !addressForm.isDefault)}
              >
                <View style={[styles.checkbox, addressForm.isDefault && styles.checkboxActive]}>
                  {addressForm.isDefault ? <View style={styles.checkboxDot} /> : null}
                </View>
                <Text style={styles.defaultToggleText}>Use as default address</Text>
              </Pressable>
              <View style={styles.formActions}>
                <Pressable
                  style={styles.cancelAddressButton}
                  onPress={() => setAddressFormOpen(false)}
                  disabled={addressSaving}
                >
                  <Text style={styles.cancelAddressText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.saveAddressButton, addressSaving && styles.saveAddressButtonDisabled]}
                  onPress={saveAddress}
                  disabled={addressSaving}
                >
                  {addressSaving ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.saveAddressText}>Save address</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : null}

          {addresses.length ? (
            <View style={styles.addressList}>
              {addresses.map((address) => {
                const active = address.id === selectedAddressId;
                return (
                  <Pressable
                    key={address.id}
                    onPress={() => setSelectedAddressId(address.id)}
                    style={[styles.addressCard, active && styles.addressCardActive]}
                  >
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active ? <View style={styles.radioDot} /> : null}
                    </View>
                    <View style={styles.addressTextWrap}>
                      <Text style={styles.addressTitle}>
                        {address.label}{address.isDefault ? ' - Default' : ''}
                      </Text>
                      <Text style={styles.addressLine} numberOfLines={3}>
                        {[address.recipient, address.line1, address.line2, address.city, address.state, address.postalCode]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : !addressFormOpen ? (
            <Text style={styles.emptyText}>No saved address found. Add a delivery address here before checkout.</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment method</Text>
          {PAYMENT_OPTIONS.map((option) => {
            const active = paymentMethod === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setPaymentMethod(option.id)}
                style={[styles.methodRow, active && styles.methodRowActive]}
              >
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
                <View style={styles.methodCopy}>
                  <Text style={styles.methodTitle}>{option.title}</Text>
                  <Text style={styles.methodSub}>
                    {option.id === 'upi' && savedUpi ? savedUpi : option.subtitle}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Coupon</Text>
          <View style={styles.couponRow}>
            <TextInput
              value={couponCode}
              onChangeText={(value) => {
                setCouponCode(value.toUpperCase());
                setCouponError(null);
              }}
              editable={!summary.couponInfo}
              placeholder="Enter Coupon Code"
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="characters"
              style={styles.couponInput}
            />
            <Pressable
              style={[styles.applyButton, couponApplying && styles.applyButtonDisabled]}
              onPress={summary.couponInfo ? removeCoupon : applyCoupon}
              disabled={couponApplying}
            >
              {couponApplying ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.applyText}>{summary.couponInfo ? 'Remove' : 'Apply Coupon'}</Text>
              )}
            </Pressable>
          </View>
          {summary.couponInfo ? (
            <Text style={styles.successText}>
              Coupon Applied Successfully. Saved {formatPrice(summary.discount)}.
            </Text>
          ) : null}
          {couponError ? <Text style={styles.couponErrorText}>{couponError}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Price breakdown</Text>
          <PriceRow label="Actual price" value={formatPrice(summary.subtotal)} />
          <PriceRow
            label={`Platform fee (${formatPercent(summary.platformFeeRate)})`}
            value={formatPrice(summary.platformFee)}
          />
          <PriceRow
            label="Delivery charges"
            value={formatPrice(summary.deliveryCharge)}
          />
          {summary.deliveryBreakdown?.length ? (
            <View style={styles.deliveryBreakdown}>
              {summary.deliveryBreakdown.map((delivery, index) => (
                <View key={`${delivery.sellerId ?? 'seller'}-${index}`} style={styles.deliveryBreakdownRow}>
                  <Text style={styles.deliveryBreakdownText} numberOfLines={1}>
                    {delivery.sellerName} - {formatDistance(delivery.distanceKm)}
                  </Text>
                  <Text style={styles.deliveryBreakdownCharge}>{formatPrice(delivery.charge)}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {summary.discount > 0 ? (
            <PriceRow label="Discount" value={`-${formatPrice(summary.discount)}`} valueColor={Colors.success} />
          ) : null}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total payable</Text>
            <Text style={styles.totalValue}>{formatPrice(summary.total)}</Text>
          </View>
        </View>

        {selectedAddress ? (
          <Text style={styles.deliveryNote}>
            Delivering to {selectedAddress.line1}
          </Text>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          disabled={paying || addressSaving || !addresses.length}
          onPress={startPayment}
          style={[styles.payButton, (paying || addressSaving || !addresses.length) && styles.payButtonDisabled]}
        >
          {paying ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.payText}>
              Pay {formatPrice(summary.total)}
            </Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function PriceRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>{label}</Text>
      <Text style={[styles.priceValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    padding: Spacing[5],
    gap: Spacing[3],
  },
  centerText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  primarySmall: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
  },
  primarySmallText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: 32,
    lineHeight: 34,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  headerSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 2,
  },
  scroll: {
    padding: Spacing[4],
    paddingBottom: 132,
    gap: Spacing[3],
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray100,
    padding: Spacing[4],
    ...Shadow.sm,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    marginBottom: Spacing[3],
    textTransform: 'uppercase',
  },
  sectionTitleCompact: {
    marginBottom: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[3],
    marginBottom: Spacing[3],
  },
  addAddressButton: {
    minHeight: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: Spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressText: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  itemRow: {
    flexDirection: 'row',
    gap: Spacing[3],
    alignItems: 'center',
  },
  summaryItems: {
    gap: Spacing[3],
  },
  itemImage: {
    width: 72,
    height: 72,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryBg,
  },
  itemPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemPlaceholderText: {
    color: Colors.primary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  itemMeta: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  itemPrice: {
    color: Colors.primary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  stepper: {
    width: 42,
    alignItems: 'center',
    gap: 6,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonDisabled: {
    opacity: 0.45,
  },
  stepperText: {
    color: Colors.primary,
    fontSize: FontSize.lg,
    fontWeight: '900',
    lineHeight: 20,
  },
  quantityText: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  addressList: {
    gap: Spacing[2],
  },
  addressForm: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primaryBg,
    padding: Spacing[3],
    marginBottom: Spacing[3],
    gap: Spacing[2],
  },
  formRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  formInput: {
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  formInputHalf: {
    flex: 1,
    minWidth: 0,
  },
  formInputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingVertical: Spacing[1],
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
  },
  checkboxDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.white,
  },
  defaultToggleText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
  formActions: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[1],
  },
  cancelAddressButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray300,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelAddressText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  saveAddressButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveAddressButtonDisabled: {
    opacity: 0.62,
  },
  saveAddressText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  addressCard: {
    flexDirection: 'row',
    gap: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray200,
    padding: Spacing[3],
    backgroundColor: Colors.white,
  },
  addressCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioActive: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  addressTextWrap: {
    flex: 1,
  },
  addressTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  addressLine: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    lineHeight: 18,
    marginTop: 4,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    lineHeight: 20,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray200,
    padding: Spacing[3],
    marginBottom: Spacing[2],
  },
  methodRowActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  methodCopy: {
    flex: 1,
  },
  methodTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  methodSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginTop: 3,
  },
  couponRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  couponInput: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray200,
    paddingHorizontal: Spacing[3],
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    backgroundColor: Colors.gray50,
  },
  applyButton: {
    borderRadius: Radius.md,
    backgroundColor: Colors.ink,
    paddingHorizontal: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  applyButtonDisabled: {
    opacity: 0.62,
  },
  applyText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  successText: {
    color: Colors.success,
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginTop: Spacing[2],
  },
  couponErrorText: {
    color: Colors.error,
    fontSize: FontSize.xs,
    fontWeight: '800',
    marginTop: Spacing[2],
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    gap: Spacing[3],
  },
  priceLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  priceValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  deliveryBreakdown: {
    borderRadius: Radius.sm,
    backgroundColor: Colors.gray50,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    marginBottom: Spacing[1],
    gap: 6,
  },
  deliveryBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[2],
  },
  deliveryBreakdownText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  deliveryBreakdownCharge: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.gray200,
    marginVertical: Spacing[2],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[3],
  },
  totalLabel: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  totalValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  deliveryNote: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: Spacing[1],
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    padding: Spacing[4],
    paddingBottom: Spacing[6],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray200,
  },
  payButton: {
    height: 54,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonDisabled: {
    opacity: 0.55,
  },
  payText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
});
