import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import Input from '@/components/auth/Input';
import Button from '@/components/auth/Button';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants';
import { useAuthStore } from '@/store/authStore';
import {
  getApiErrorMessage,
  getPasswordStrength,
  isValidEmail,
  validateName,
  validatePassword,
  validateContact,
} from '@/utils/validation';

type Role = 'buyer' | 'seller';
type SellerType = 'individual' | 'company';

const ROLE_COPY: Record<Role, { title: string; subtitle: string }> = {
  buyer: {
    title: 'Buyer',
    subtitle: 'Shop from local sellers and save addresses for checkout.',
  },
  seller: {
    title: 'Seller',
    subtitle: 'List products, run live drops, and manage local orders.',
  },
};

const CATEGORIES = ['Clothing', 'General Store', 'Beauty', 'Home', 'Food', 'Electronics'];

const isPlusCode = (value?: string | null) =>
  Boolean(value && /^[23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,}/i.test(value.trim()));

const formatReadableAddress = (place?: Location.LocationGeocodedAddress) => {
  if (!place) return '';
  const parts = [
    !isPlusCode(place.name) ? place.name : null,
    place.street,
    place.district,
    place.city,
    place.region,
    place.postalCode,
    place.country,
  ].filter(Boolean) as string[];

  return [...new Set(parts)].join(', ');
};

export default function RegisterScreen() {
  const router = useRouter();
  const registerAction = useAuthStore((s) => s.registerAction);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [role, setRole] = useState<Role | null>(null);
  const [step, setStep] = useState(1);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [locationCity, setLocationCity] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState<SellerType>('individual');
  const [category, setCategory] = useState('');
  const [website, setWebsite] = useState('');
  const [panCard, setPanCard] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [incorporationCertificate, setIncorporationCertificate] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const maxStep = role === 'seller' ? 3 : 2;
  const pwStrength = getPasswordStrength(password);
  const title = step === 1
    ? 'Choose your role'
    : role === 'seller'
      ? step === 2 ? 'Business details' : 'Bank details'
      : 'Buyer details';

  const subtitle = step === 1
    ? 'Tell us how you want to use Vyom.'
    : role === 'seller'
      ? 'Set up your seller identity for verification.'
      : 'Your address is saved for faster checkout.';

  const selectedCategoryLabel = useMemo(() => category || 'Choose shop category', [category]);

  const requestExactAddress = async () => {
    try {
      setLocating(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location needed', 'Allow location access to save your exact seller pickup address.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const places = await Location.reverseGeocodeAsync(position.coords).catch(() => []);
      const place = places[0];
      const exactAddress = formatReadableAddress(place);

      setLocationCity(place?.city ?? place?.district ?? '');
      setLatitude(position.coords.latitude);
      setLongitude(position.coords.longitude);
      if (exactAddress) {
        setAddress(exactAddress);
      } else {
        Alert.alert('Address needed', 'Location was saved, but please type the full pickup address buyers can understand.');
      }
    } catch {
      Alert.alert('Location failed', 'Could not read your location. Please try again or enter the full address manually.');
    } finally {
      setLocating(false);
    }
  };

  const validateAccountFields = () => {
    const nameError = role === 'seller'
      ? (!businessName.trim() ? 'Business name is required.' : '')
      : validateName(fullName);
    if (nameError) return nameError;
    if (!email.trim() || !isValidEmail(email)) return 'Enter a valid email address.';
    const contactError = validateContact(contact);
    if (contactError) return contactError;
    const passwordError = validatePassword(password);
    if (passwordError) return passwordError;
    if (!confirm || confirm !== password) return 'Passwords do not match.';
    return '';
  };

  const validateStep = () => {
    if (step === 1) return role ? '' : 'Choose Buyer or Seller to continue.';

    if (role === 'buyer') {
      const accountError = validateAccountFields();
      if (accountError) return accountError;
      if (!address.trim()) return 'Address is required for buyer signup.';
      return '';
    }

    if (step === 2) {
      const accountError = validateAccountFields();
      if (accountError) return accountError;
      if (!category.trim()) return 'Category is required.';
      if (!address.trim()) return 'Pickup address is required for seller signup.';
      if (!panCard.trim()) return 'PAN card is required.';
      if (businessType === 'individual' && !aadhaar.trim()) return 'Aadhaar is required for individual sellers.';
      if (businessType === 'company' && !incorporationCertificate.trim()) {
        return 'Certificate of incorporation is required for companies.';
      }
      return '';
    }

    if (!accountNumber.trim()) return 'Account number is required.';
    if (!ifscCode.trim()) return 'IFSC code is required.';
    return '';
  };

  const goNext = () => {
    const error = validateStep();
    if (error) {
      Alert.alert('Check details', error);
      return;
    }
    if (step < maxStep) setStep((value) => value + 1);
  };

  const submit = async () => {
    if (isSubmittingRef.current || isLoading || isSubmitting) return;

    const error = validateStep();
    if (error) {
      Alert.alert('Check details', error);
      return;
    }
    if (!role) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedMobile = contact.trim();
      const payload = role === 'buyer'
        ? {
            name: fullName.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            address: address.trim(),
            latitude,
            longitude,
            city: locationCity || null,
            password,
            role,
          }
        : {
            name: businessName.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            address: address.trim(),
            latitude,
            longitude,
            city: locationCity || null,
            password,
            role,
            seller: {
              businessName: businessName.trim(),
              businessType,
              category: category.trim(),
              website: website.trim() || null,
              pickupAddress: address.trim(),
              panCard: panCard.trim(),
              aadhaar: businessType === 'individual' ? aadhaar.trim() : null,
              incorporationCertificate: businessType === 'company' ? incorporationCertificate.trim() : null,
              bankAccount: {
                accountNumber: accountNumber.trim(),
                ifscCode: ifscCode.trim().toUpperCase(),
              },
            },
          };

      const result = await registerAction(payload);
      router.push({
        pathname: '/email-verification',
        params: { userId: result.userId, email: result.email },
      });
    } catch (err) {
      Alert.alert('Registration Failed', getApiErrorMessage(err));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const primaryAction = step === maxStep ? submit : goNext;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.blob} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>{'< Back'}</Text>
          </TouchableOpacity>

          <View style={styles.logoRow}>
            <View style={styles.logoDot} />
            <Text style={styles.logoText}>vyom</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.stepHeader}>
              <View>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardSub}>{subtitle}</Text>
              </View>
              <Text style={styles.stepCount}>Step {step}/{maxStep}</Text>
            </View>

            <View style={styles.stepTrack}>
              {Array.from({ length: maxStep }).map((_, index) => (
                <View key={index} style={[styles.stepBar, index < step && styles.stepBarActive]} />
              ))}
            </View>

            {step === 1 ? (
              <View style={styles.roleGrid}>
                {(['buyer', 'seller'] as Role[]).map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[styles.roleCard, role === item && styles.roleCardActive]}
                    onPress={() => setRole(item)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.roleTitle, role === item && styles.roleTitleActive]}>{ROLE_COPY[item].title}</Text>
                    <Text style={styles.roleSub}>{ROLE_COPY[item].subtitle}</Text>
                    <View style={[styles.rolePill, role === item && styles.rolePillActive]}>
                      <Text style={[styles.rolePillText, role === item && styles.rolePillTextActive]}>
                        {role === item ? 'Selected' : 'Choose'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {role === 'buyer' && step === 2 ? (
              <>
                <Input label="Full Name" placeholder="Your full name" value={fullName} onChangeText={setFullName} autoCapitalize="words" />
                <Input label="Email Address" placeholder="you@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <Input label="Contact" placeholder="Mobile number" value={contact} onChangeText={setContact} keyboardType="phone-pad" />
                <Input label="Address" placeholder="House, street, city" value={address} onChangeText={setAddress} multiline />
                <PasswordFields
                  password={password}
                  confirm={confirm}
                  strength={pwStrength}
                  onPassword={setPassword}
                  onConfirm={setConfirm}
                />
              </>
            ) : null}

            {role === 'seller' && step === 2 ? (
              <>
                <Input label="Business Name" placeholder="Store or company name" value={businessName} onChangeText={setBusinessName} />
                <Text style={styles.fieldLabel}>Business Type</Text>
                <Segmented<SellerType>
                  options={[
                    { label: 'Individual', value: 'individual' },
                    { label: 'Company', value: 'company' },
                  ]}
                  value={businessType}
                  onChange={setBusinessType}
                />
                <Text style={styles.fieldLabel}>Category</Text>
                <View style={styles.categoryWrap}>
                  {CATEGORIES.map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={[styles.categoryChip, category === item && styles.categoryChipActive]}
                      onPress={() => setCategory(item)}
                    >
                      <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.selectedCategory}>{selectedCategoryLabel}</Text>
                <Input label="Website (optional)" placeholder="yourstore.com" value={website} onChangeText={setWebsite} autoCapitalize="none" />
                <View style={styles.locationBox}>
                  <View style={styles.locationCopy}>
                    <Text style={styles.locationTitle}>Pickup address</Text>
                    <Text style={styles.locationText} numberOfLines={3}>
                      {address || 'Use your current location or enter the full shop pickup address.'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.locationButton, locating && styles.locationButtonDisabled]}
                    onPress={requestExactAddress}
                    disabled={locating}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.locationButtonText}>{locating ? 'Locating...' : 'Use Current Location'}</Text>
                  </TouchableOpacity>
                </View>
                <Input label="Full Pickup Address" placeholder="Shop number, street, locality, city" value={address} onChangeText={setAddress} multiline />
                <Input label="PAN Card" placeholder="PAN number" value={panCard} onChangeText={setPanCard} autoCapitalize="characters" />
                {businessType === 'individual' ? (
                  <Input label="Aadhaar" placeholder="Aadhaar number" value={aadhaar} onChangeText={setAadhaar} keyboardType="number-pad" />
                ) : (
                  <Input
                    label="Certificate of Incorporation"
                    placeholder="Certificate ID or reference"
                    value={incorporationCertificate}
                    onChangeText={setIncorporationCertificate}
                  />
                )}
                <View style={styles.subSection}>
                  <Text style={styles.subSectionTitle}>Account login</Text>
                  <Input label="Email Address" placeholder="business@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                  <Input label="Contact" placeholder="Business contact" value={contact} onChangeText={setContact} keyboardType="phone-pad" />
                  <PasswordFields
                    password={password}
                    confirm={confirm}
                    strength={pwStrength}
                    onPassword={setPassword}
                    onConfirm={setConfirm}
                  />
                </View>
              </>
            ) : null}

            {role === 'seller' && step === 3 ? (
              <>
                <Input label="Account Number" placeholder="Bank account number" value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" />
                <Input label="IFSC Code" placeholder="IFSC code" value={ifscCode} onChangeText={setIfscCode} autoCapitalize="characters" />
              </>
            ) : null}

            <View style={styles.actions}>
              {step > 1 ? (
                <Button title="Back" variant="secondary" onPress={() => setStep((value) => value - 1)} style={styles.actionButton} />
              ) : null}
              <Button
                title={step === maxStep ? 'Create Account' : 'Continue'}
                onPress={primaryAction}
                loading={isLoading || isSubmitting}
                disabled={isLoading || isSubmitting}
                style={styles.actionButton}
              />
            </View>

            <Text style={styles.terms}>
              By creating an account, you agree to our <Text style={styles.termsLink}>Terms</Text> and <Text style={styles.termsLink}>Privacy Policy</Text>.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/login')}>
              <Text style={styles.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PasswordFields({
  password,
  confirm,
  strength,
  onPassword,
  onConfirm,
}: {
  password: string;
  confirm: string;
  strength: ReturnType<typeof getPasswordStrength>;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
}) {
  return (
    <>
      <Input label="Password" placeholder="Min. 8 characters" value={password} onChangeText={onPassword} isPassword />
      {password.length > 0 ? (
        <View style={styles.strengthRow}>
          {[1, 2, 3, 4, 5].map((item) => (
            <View
              key={item}
              style={[
                styles.strengthBar,
                { backgroundColor: item <= strength.score ? strength.color : Colors.gray200 },
              ]}
            />
          ))}
          <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
        </View>
      ) : null}
      <Input label="Confirm Password" placeholder="Repeat password" value={confirm} onChangeText={onConfirm} isPassword />
    </>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ label: string; value: T }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[styles.segment, value === option.value && styles.segmentActive]}
          onPress={() => onChange(option.value)}
        >
          <Text style={[styles.segmentText, value === option.value && styles.segmentTextActive]}>{option.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[10],
  },
  blob: {
    position: 'absolute',
    top: -72,
    right: -86,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: Colors.primaryBg,
    opacity: 0.9,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing[2],
  },
  backText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '800' },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    marginBottom: Spacing[5],
  },
  logoDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  logoText: {
    fontSize: FontSize['2xl'],
    fontWeight: '900',
    fontStyle: 'italic',
    color: Colors.ink,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing[5],
    ...Shadow.lg,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing[3],
  },
  cardTitle: {
    fontSize: FontSize['2xl'],
    fontWeight: '900',
    color: Colors.textPrimary,
    marginBottom: Spacing[1],
  },
  cardSub: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    lineHeight: 20,
    maxWidth: 250,
  },
  stepCount: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: '900',
    backgroundColor: Colors.primaryBg,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 7,
  },
  stepTrack: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginVertical: Spacing[5],
  },
  stepBar: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.gray200,
  },
  stepBarActive: {
    backgroundColor: Colors.primary,
  },
  roleGrid: {
    gap: Spacing[3],
  },
  roleCard: {
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    padding: Spacing[5],
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  roleTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  roleTitleActive: {
    color: Colors.primary,
  },
  roleSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: Spacing[1],
  },
  rolePill: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
    paddingHorizontal: Spacing[3],
    paddingVertical: 7,
    marginTop: Spacing[3],
  },
  rolePillActive: {
    backgroundColor: Colors.primary,
  },
  rolePillText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  rolePillTextActive: {
    color: Colors.white,
  },
  fieldLabel: {
    color: Colors.inkLight,
    fontSize: FontSize.sm,
    fontWeight: '700',
    marginBottom: Spacing[2],
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.primaryBg,
    borderRadius: Radius.full,
    padding: 4,
    marginBottom: Spacing[5],
  },
  segment: {
    flex: 1,
    borderRadius: Radius.full,
    paddingVertical: Spacing[3],
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  segmentTextActive: {
    color: Colors.white,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginBottom: Spacing[2],
  },
  categoryChip: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 8,
    backgroundColor: Colors.gray100,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  categoryTextActive: {
    color: Colors.white,
  },
  selectedCategory: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginBottom: Spacing[4],
  },
  locationBox: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primaryBg,
    padding: Spacing[3],
    marginBottom: Spacing[4],
    gap: Spacing[3],
  },
  locationCopy: {
    gap: 3,
  },
  locationTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    lineHeight: 18,
  },
  locationButton: {
    minHeight: 42,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
  },
  locationButtonDisabled: {
    opacity: 0.62,
  },
  locationButtonText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  subSection: {
    marginTop: Spacing[2],
    paddingTop: Spacing[4],
    borderTopWidth: 1,
    borderTopColor: Colors.gray200,
  },
  subSectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    marginBottom: Spacing[3],
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
    marginTop: -Spacing[3],
    marginBottom: Spacing[3],
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: FontSize.xs,
    fontWeight: '800',
    minWidth: 46,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing[3],
    marginTop: Spacing[2],
  },
  actionButton: {
    flex: 1,
  },
  terms: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing[4],
    lineHeight: 18,
  },
  termsLink: { color: Colors.primary, fontWeight: '800' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing[6],
  },
  footerText: { fontSize: FontSize.base, color: Colors.textSecondary },
  footerLink: {
    fontSize: FontSize.base,
    color: Colors.primary,
    fontWeight: '900',
  },
});
