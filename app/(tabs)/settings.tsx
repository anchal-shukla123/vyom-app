import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import AppHeader from '@/components/layout/AppHeader';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import authService from '@/services/api/authService';
import { accountService } from '@/services/accountService';
import { useAuthStore, useUser } from '@/store/authStore';
import { AppThemeMode, useAppTheme, useThemeStore } from '@/store/themeStore';
import { AccountDashboard, AccountOrder } from '@/types/account.types';

type Sheet = 'orders' | 'wishlist' | 'addresses' | 'plus' | 'history' | 'policies' | null;
type IconName = 'orders' | 'heart' | 'saved' | 'address' | 'seller' | 'plus' | 'history' | 'lock' | 'info';

const formatMoney = (value: number, currency = 'INR') =>
  `${currency} ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const titleCase = (value?: string | null) =>
  (value || 'buyer').replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const initialsFor = (name?: string | null) => {
  const parts = (name || 'Vyom User').trim().split(/\s+/);
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'V';
};

const cleanAddressValue = (value?: string | null) => {
  if (!value || typeof value !== 'string') return null;
  const normalized = value
    .replace(/\b(latitude|longitude|lat|lng|lon)\b\s*[:=]?\s*-?\d+(?:\.\d+)?/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/,+/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();
  if (!normalized) return null;
  if (/^-?\d{1,3}(?:\.\d+)?\s*,\s*-?\d{1,3}(?:\.\d+)?$/.test(normalized)) return null;
  return normalized;
};

function SvgIcon({ name, color, size = 18 }: { name: IconName; color: string; size?: number }) {
  const common = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'orders' ? (
        <G {...common}>
          <Path d="M6 7h12l-1.2 11H7.2L6 7Z" />
          <Path d="M9 7a3 3 0 0 1 6 0" />
        </G>
      ) : null}
      {name === 'heart' ? (
        <Path
          d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      ) : null}
      {name === 'saved' ? (
        <Path
          d="M7 4h10v16l-5-3-5 3V4Z"
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      ) : null}
      {name === 'address' ? (
        <G {...common}>
          <Path d="M5 10h14v9H5z" />
          <Path d="M8 10V6h8v4" />
          <Path d="M9 15h6" />
        </G>
      ) : null}
      {name === 'seller' ? (
        <G {...common}>
          <Path d="M4 9h16l-1-4H5L4 9Z" />
          <Path d="M6 9v10h12V9" />
          <Path d="M9 19v-5h6v5" />
        </G>
      ) : null}
      {name === 'plus' ? (
        <G {...common}>
          <Path d="M12 4v16" />
          <Path d="M4 12h16" />
          <Path d="M7 7h10v10H7z" opacity={0.35} />
        </G>
      ) : null}
      {name === 'history' ? (
        <G {...common}>
          <Path d="M4 12a8 8 0 1 0 3-6.2" />
          <Path d="M4 5v5h5" />
          <Path d="M12 8v5l3 2" />
        </G>
      ) : null}
      {name === 'lock' ? (
        <G {...common}>
          <Rect x="5" y="10" width="14" height="10" rx="2" />
          <Path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <Path d="M12 14v2" />
        </G>
      ) : null}
      {name === 'info' ? (
        <G {...common}>
          <Circle cx="12" cy="12" r="8" />
          <Path d="M12 11v5" />
          <Path d="M12 8h.01" />
        </G>
      ) : null}
    </Svg>
  );
}

function IconBubble({ name, tone = 'pink' }: { name: IconName; tone?: 'pink' | 'green' | 'purple' | 'amber' | 'gray' }) {
  const appTheme = useAppTheme();
  const colorMap = {
    pink: [appTheme.colors.primarySoft, appTheme.colors.primary],
    green: [appTheme.isDark ? 'rgba(34,160,107,0.16)' : Colors.greenBg, Colors.green],
    purple: [appTheme.isDark ? 'rgba(123,97,255,0.18)' : Colors.purpleBg, Colors.purple],
    amber: [appTheme.isDark ? 'rgba(217,119,6,0.16)' : Colors.amberBg, Colors.amber],
    gray: [appTheme.colors.input, appTheme.colors.subtle],
  } as const;
  const [bg, fg] = colorMap[tone];
  return (
    <View style={[s.iconBubble, { backgroundColor: bg }]}>
      <SvgIcon name={name} color={fg} />
    </View>
  );
}

function Row({
  icon,
  tone,
  title,
  subtitle,
  badge,
  onPress,
}: {
  icon: IconName;
  tone?: 'pink' | 'green' | 'purple' | 'amber' | 'gray';
  title: string;
  subtitle: string;
  badge?: string | number;
  onPress?: () => void;
}) {
  const appTheme = useAppTheme();
  return (
    <TouchableOpacity style={s.row} activeOpacity={0.78} onPress={onPress}>
      <IconBubble name={icon} tone={tone} />
      <View style={s.rowCopy}>
        <View style={s.rowTitleLine}>
          <Text style={[s.rowTitle, { color: appTheme.colors.text }]} numberOfLines={1}>{title}</Text>
          {badge !== undefined ? (
            <View style={s.badge}>
              <Text style={s.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[s.rowSubtitle, { color: appTheme.colors.subtle }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <Text style={[s.chevron, { color: appTheme.colors.subtle }]}>{'>'}</Text>
    </TouchableOpacity>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  const appTheme = useAppTheme();
  return (
    <View style={[s.sectionCard, { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border, shadowOpacity: appTheme.isDark ? 0 : 0.06 }]}>
      <Text style={[s.sectionLabel, { color: appTheme.colors.subtle }]}>{label}</Text>
      {children}
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function OrderLine({ order }: { order: AccountOrder }) {
  const appTheme = useAppTheme();
  const first = order.previewItems[0]?.name ?? 'Order';
  return (
    <View style={[s.orderLine, { backgroundColor: appTheme.colors.input }]}>
      <View>
        <Text style={[s.orderTitle, { color: appTheme.colors.text }]} numberOfLines={1}>{first}</Text>
        <Text style={[s.orderMeta, { color: appTheme.colors.subtle }]}>{titleCase(order.status)} · {order.itemCount || 1} item</Text>
      </View>
      <Text style={s.orderTotal}>{formatMoney(order.totalAmount, order.currency)}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const user = useUser();
  const logoutAction = useAuthStore((state) => state.logoutAction);
  const setUser = useAuthStore((state) => state.setUser);

  const [dashboard, setDashboard] = useState<AccountDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sellerOpen, setSellerOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasLoadedRef = useRef(false);
  const appTheme = useAppTheme();
  const themeMode = useThemeStore((state) => state.mode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  const profile = dashboard?.profile ?? user;
  const stats = dashboard?.stats ?? { orders: 0, wishlist: 0, following: 0, reviews: 0, addresses: 0 };
  const sellerPickupAddress = dashboard?.account?.sellerOnboarding?.pickupAddress ?? null;
  const profileAddress = cleanAddressValue(sellerPickupAddress) || cleanAddressValue(profile?.address) || cleanAddressValue(profile?.city);

  const loadDashboard = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    try {
      if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setError(null);
      const data = await accountService.getDashboard();
      if (!useAuthStore.getState().accessToken) return;
      setDashboard(data.dashboard);
      setUser(data.dashboard.profile);
      hasLoadedRef.current = true;
    } catch (err: any) {
      if (!useAuthStore.getState().accessToken) return;
      setError(err?.message ?? 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUser]);

  useFocusEffect(
    useCallback(() => {
      if (!useAuthStore.getState().accessToken) return;
      loadDashboard(hasLoadedRef.current ? 'refresh' : 'initial');
    }, [loadDashboard])
  );

  const confirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      setDashboard(null);
      hasLoadedRef.current = false;
      await logoutAction();
      router.replace('/(auth)/login');
    } catch (err: any) {
      Alert.alert('Log out failed', err?.message ?? 'Please try again.');
    } finally {
      setIsLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const submitProfile = async (form: ProfileFormState) => {
    setSaving(true);
    try {
      const response = await accountService.updateProfile(form);
      setUser(response.data.user);
      setProfileOpen(false);
      await loadDashboard('refresh');
    } catch (err: any) {
      Alert.alert('Profile update failed', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const submitSeller = async (form: SellerFormState) => {
    setSaving(true);
    try {
      await accountService.submitSellerOnboarding(form);
      setSellerOpen(false);
      await loadDashboard('refresh');
      Alert.alert('Submitted', 'Your seller onboarding is queued for review.');
    } catch (err: any) {
      Alert.alert('Seller onboarding failed', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleTwoFactor = async (enabled: boolean) => {
    setSaving(true);
    try {
      await accountService.updateSecurity({ twoFactorEnabled: enabled });
      await loadDashboard('refresh');
    } catch (err: any) {
      Alert.alert('Security update failed', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!profile?.email) {
      Alert.alert('Email missing', 'Add an email address before requesting a reset link.');
      return;
    }
    setSaving(true);
    try {
      await authService.forgotPassword({ email: profile.email });
      Alert.alert('Reset link requested', 'If this email is registered, a reset link has been sent.');
    } catch (err: any) {
      Alert.alert('Password reset failed', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDataExport = async () => {
    setSaving(true);
    try {
      await accountService.requestDataExport();
      await loadDashboard('refresh');
      Alert.alert('Export queued', 'We will prepare your account export.');
    } catch (err: any) {
      Alert.alert('Export failed', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const sheetTitle = useMemo(() => {
    if (sheet === 'orders') return 'My Orders';
    if (sheet === 'wishlist') return 'Wishlist';
    if (sheet === 'addresses') return 'Saved Addresses';
    if (sheet === 'plus') return 'Vyapari Plus';
    if (sheet === 'history') return 'Purchase History';
    if (sheet === 'policies') return 'Terms and Licences';
    return '';
  }, [sheet]);

  if (loading && !dashboard) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
        <StatusBar barStyle={appTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={appTheme.colors.surface} />
        <View style={s.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={[s.centerText, { color: appTheme.colors.muted }]}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <StatusBar barStyle={appTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={appTheme.colors.surface} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard('refresh')}
            tintColor={Colors.primary}
          />
        }
      >
        <AppHeader />

        <View
          style={[
            s.hero,
            {
              backgroundColor: appTheme.isDark ? appTheme.colors.surface : Colors.primary,
              borderColor: appTheme.isDark ? appTheme.colors.border : 'transparent',
              shadowOpacity: appTheme.isDark ? 0 : 0.12,
            },
          ]}
        >
          <View style={s.heroTop}>
            <View style={s.avatarRing}>
              {profile?.profileImage ? (
                <Image source={{ uri: profile.profileImage }} style={s.avatarImage} />
              ) : (
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{initialsFor(profile?.name)}</Text>
                </View>
              )}
            </View>
            <View style={s.heroCopy}>
              <Text style={s.heroName} numberOfLines={1}>{profile?.name ?? 'Vyom User'}</Text>
              <Text style={s.heroMeta} numberOfLines={1}>
                {profileAddress || 'Add your address'} - {titleCase(profile?.role)}
              </Text>
              <View style={s.heroActions}>
                {profile?.role === 'seller' ? (
                  <TouchableOpacity
                    style={s.viewProfileButton}
                    activeOpacity={0.82}
                    onPress={() => router.push({ pathname: '/seller/[sellerId]', params: { sellerId: profile.id } })}
                  >
                    <Text style={s.viewProfileText}>View Profile</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity style={s.editButton} activeOpacity={0.82} onPress={() => setProfileOpen(true)}>
                  <Text style={s.editText}>Edit Profile</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={s.statsStrip}>
            <Stat value={stats.orders} label="Orders" />
            <Stat value={stats.wishlist} label="Wishlist" />
            <Stat value={stats.following} label="Following" />
            <Stat value={stats.reviews} label="Reviews" />
          </View>
        </View>

        {error ? (
          <TouchableOpacity style={[s.errorBox, { backgroundColor: appTheme.isDark ? 'rgba(248,113,113,0.12)' : Colors.errorBg, borderColor: appTheme.isDark ? 'rgba(248,113,113,0.28)' : Colors.errorBorder }]} onPress={() => loadDashboard('refresh')} activeOpacity={0.8}>
            <Text style={s.errorText}>{error}</Text>
            <Text style={s.retryText}>Tap to retry</Text>
          </TouchableOpacity>
        ) : null}

        <Section label="Shopping">
          <Row icon="orders" title="My Orders" subtitle="Track, return, reorder" tone="pink" onPress={() => router.push('/(tabs)/orders')} />
          <Row icon="heart" title="Wishlist" subtitle={`${stats.wishlist} saved items`} tone="pink" badge={stats.wishlist} onPress={() => router.push('/(tabs)/wishlist')} />
          <Row icon="saved" title="Saved Posts" subtitle="Posts saved from feed and profiles" tone="purple" onPress={() => router.push('/saved-posts')} />
          <Row icon="address" title="Saved Addresses" subtitle={`${stats.addresses} saved locations`} tone="green" onPress={() => setSheet('addresses')} />
        </Section>

        <Section label="Account">
          <Row
            icon="seller"
            title="Become a Seller"
            subtitle={dashboard?.account.sellerOnboarding?.status ? `Status: ${titleCase(dashboard.account.sellerOnboarding.status)}` : 'Start selling in minutes'}
            tone="purple"
            badge={dashboard?.account.sellerOnboarding ? titleCase(dashboard.account.sellerOnboarding.status) : 'New'}
            onPress={() => setSellerOpen(true)}
          />
          <Row
            icon="seller"
            title="Seller Dashboard"
            subtitle="Sales, orders, products, wallet and analytics"
            tone="green"
            badge="Hub"
            onPress={() => router.push('/seller-dashboard')}
          />
          <Row icon="plus" title="Vyapari Plus" subtitle="Exclusive deals and free delivery" tone="amber" onPress={() => setSheet('plus')} />
          <Row icon="history" title="Purchase History" subtitle="All-time transactions" tone="green" onPress={() => setSheet('history')} />
          <Row icon="info" title="App Theme" subtitle={`Current: ${titleCase(themeMode)}`} tone={appTheme.isDark ? 'purple' : 'gray'} onPress={() => setThemeOpen(true)} />
          <Row icon="lock" title="Privacy & Security" subtitle="Password, 2FA, data export" tone="gray" onPress={() => setPrivacyOpen(true)} />
          <Row icon="info" title="Terms, Policies and Licences" subtitle="App information and legal" tone="gray" onPress={() => setSheet('policies')} />
        </Section>

        <TouchableOpacity
          style={[s.logoutButton, { backgroundColor: appTheme.colors.primarySoft, borderColor: appTheme.isDark ? 'rgba(255,107,133,0.34)' : Colors.primaryBorder }, isLoggingOut && s.disabled]}
          onPress={() => setLogoutOpen(true)}
          disabled={isLoggingOut}
          activeOpacity={0.82}
        >
          {isLoggingOut ? <ActivityIndicator color={Colors.primary} /> : <Text style={s.logoutText}>{'<- Log Out'}</Text>}
        </TouchableOpacity>
      </ScrollView>

      <ProfileModal
        visible={profileOpen}
        profile={profile}
        sellerOnboarding={dashboard?.account.sellerOnboarding}
        bankAccount={dashboard?.account.bankAccount}
        saving={saving}
        onClose={() => setProfileOpen(false)}
        onSubmit={submitProfile}
      />
      <SellerModal
        visible={sellerOpen}
        seller={dashboard?.account.sellerOnboarding ?? null}
        profile={profile}
        saving={saving}
        onClose={() => setSellerOpen(false)}
        onSubmit={submitSeller}
      />
      <PrivacyModal
        visible={privacyOpen}
        security={dashboard?.feedback.privacySecurity ?? null}
        saving={saving}
        onClose={() => setPrivacyOpen(false)}
        onPasswordReset={handlePasswordReset}
        onDataExport={handleDataExport}
        onTwoFactor={handleTwoFactor}
      />
      <ThemeModal
        visible={themeOpen}
        mode={themeMode}
        onClose={() => setThemeOpen(false)}
        onSelect={(mode) => {
          setThemeMode(mode);
          setThemeOpen(false);
        }}
      />
      <FormModal
        visible={logoutOpen}
        title="Log out"
        onClose={() => {
          if (!isLoggingOut) setLogoutOpen(false);
        }}
      >
        <Text style={[s.logoutConfirmText, { color: appTheme.colors.muted }]}>
          Do you want to sign out of Vyom on this device?
        </Text>
        <View style={s.modalActions}>
          <SecondaryButton label="Cancel" onPress={() => setLogoutOpen(false)} disabled={isLoggingOut} />
          <PrimaryButton label="Log out" loading={isLoggingOut} onPress={confirmLogout} />
        </View>
      </FormModal>
      <DetailSheet
        visible={!!sheet}
        title={sheetTitle}
        sheet={sheet}
        dashboard={dashboard}
        onClose={() => setSheet(null)}
      />
    </SafeAreaView>
  );
}

interface ProfileFormState {
  name: string;
  city: string;
  mobile: string;
  address: string;
  website: string;
  bankAccountNumber: string;
  bankIfscCode: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function ProfileModal({
  visible,
  profile,
  sellerOnboarding,
  bankAccount,
  saving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  profile: AccountDashboard['profile'] | ReturnType<typeof useUser>;
  sellerOnboarding: AccountDashboard['account']['sellerOnboarding'] | null | undefined;
  bankAccount: AccountDashboard['account']['bankAccount'] | null | undefined;
  saving: boolean;
  onClose: () => void;
  onSubmit: (form: ProfileFormState) => void;
}) {
  const [form, setForm] = useState<ProfileFormState>({
    name: '',
    city: '',
    mobile: '',
    address: '',
    website: '',
    bankAccountNumber: '',
    bankIfscCode: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (visible) {
      setForm({
        name: profile?.name ?? '',
        city: profile?.city ?? '',
        mobile: profile?.mobile ?? '',
        address: profile?.address ?? '',
        website: sellerOnboarding?.website ?? '',
        bankAccountNumber: bankAccount?.accountNumber ?? '',
        bankIfscCode: bankAccount?.ifscCode ?? '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    }
  }, [bankAccount, profile, sellerOnboarding, visible]);

  return (
    <FormModal visible={visible} title="Edit Profile" onClose={onClose}>
      <Field label="Name" value={form.name} onChangeText={(name) => setForm((f) => ({ ...f, name }))} />
      <Field label="City" value={form.city} onChangeText={(city) => setForm((f) => ({ ...f, city }))} />
      <Field label="Mobile" value={form.mobile} onChangeText={(mobile) => setForm((f) => ({ ...f, mobile }))} keyboardType="phone-pad" />
      <Field label="Address" value={form.address} onChangeText={(address) => setForm((f) => ({ ...f, address }))} multiline />
      <Field label="Website URL" value={form.website} onChangeText={(website) => setForm((f) => ({ ...f, website }))} />
      <Field label="Bank Account Number" value={form.bankAccountNumber} onChangeText={(bankAccountNumber) => setForm((f) => ({ ...f, bankAccountNumber }))} keyboardType="number-pad" />
      <Field label="Bank IFSC Code" value={form.bankIfscCode} onChangeText={(bankIfscCode) => setForm((f) => ({ ...f, bankIfscCode }))} />
      <Field label="Current Password" value={form.currentPassword} onChangeText={(currentPassword) => setForm((f) => ({ ...f, currentPassword }))} secureTextEntry />
      <Field label="New Password" value={form.newPassword} onChangeText={(newPassword) => setForm((f) => ({ ...f, newPassword }))} secureTextEntry />
      <Field label="Confirm New Password" value={form.confirmPassword} onChangeText={(confirmPassword) => setForm((f) => ({ ...f, confirmPassword }))} secureTextEntry />
      <PrimaryButton label="Save Profile" loading={saving} onPress={() => onSubmit(form)} />
    </FormModal>
  );
}

interface SellerFormState {
  businessName: string;
  businessType: string;
  category: string;
  website: string;
  phone: string;
  pickupAddress: string;
  gstNumber: string;
}

function SellerModal({
  visible,
  seller,
  profile,
  saving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  seller: AccountDashboard['account']['sellerOnboarding'];
  profile: AccountDashboard['profile'] | ReturnType<typeof useUser>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (form: SellerFormState) => void;
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<SellerFormState>({
    businessName: '',
    businessType: 'Local shop',
    category: '',
    website: '',
    phone: '',
    pickupAddress: '',
    gstNumber: '',
  });

  useEffect(() => {
    if (visible) {
      setStep(0);
      setForm({
        businessName: seller?.businessName ?? '',
        businessType: seller?.businessType ?? 'Local shop',
        category: seller?.category ?? '',
        website: seller?.website ?? '',
        phone: seller?.phone ?? profile?.mobile ?? '',
        pickupAddress: seller?.pickupAddress ?? profile?.address ?? '',
        gstNumber: seller?.gstNumber ?? '',
      });
    }
  }, [profile, seller, visible]);

  return (
    <FormModal visible={visible} title="Seller Onboarding" onClose={onClose}>
      <View style={s.steps}>
        {[0, 1, 2].map((item) => <View key={item} style={[s.stepDot, item <= step && s.stepDotActive]} />)}
      </View>
      {step === 0 ? (
        <>
          <Field label="Business Name" value={form.businessName} onChangeText={(businessName) => setForm((f) => ({ ...f, businessName }))} />
          <Field label="Business Type" value={form.businessType} onChangeText={(businessType) => setForm((f) => ({ ...f, businessType }))} />
        </>
      ) : null}
      {step === 1 ? (
        <>
          <Field label="Category" value={form.category} onChangeText={(category) => setForm((f) => ({ ...f, category }))} />
          <Field label="Website" value={form.website} onChangeText={(website) => setForm((f) => ({ ...f, website }))} />
          <Field label="Phone" value={form.phone} onChangeText={(phone) => setForm((f) => ({ ...f, phone }))} keyboardType="phone-pad" />
        </>
      ) : null}
      {step === 2 ? (
        <>
          <Field label="Pickup Address" value={form.pickupAddress} onChangeText={(pickupAddress) => setForm((f) => ({ ...f, pickupAddress }))} multiline />
          <Field label="GST Number (optional)" value={form.gstNumber} onChangeText={(gstNumber) => setForm((f) => ({ ...f, gstNumber }))} />
        </>
      ) : null}
      <View style={s.modalActions}>
        {step > 0 ? <SecondaryButton label="Back" onPress={() => setStep((value) => value - 1)} /> : null}
        <PrimaryButton
          label={step === 2 ? 'Submit' : 'Continue'}
          loading={saving}
          onPress={() => step === 2 ? onSubmit(form) : setStep((value) => value + 1)}
        />
      </View>
    </FormModal>
  );
}

function PrivacyModal({
  visible,
  security,
  saving,
  onClose,
  onPasswordReset,
  onDataExport,
  onTwoFactor,
}: {
  visible: boolean;
  security: AccountDashboard['feedback']['privacySecurity'] | null;
  saving: boolean;
  onClose: () => void;
  onPasswordReset: () => void;
  onDataExport: () => void;
  onTwoFactor: (enabled: boolean) => void;
}) {
  const appTheme = useAppTheme();
  return (
    <FormModal visible={visible} title="Privacy & Security" onClose={onClose}>
      <View style={[s.securityRow, { backgroundColor: appTheme.colors.input }]}>
        <View>
          <Text style={[s.securityTitle, { color: appTheme.colors.text }]}>Two-factor authentication</Text>
          <Text style={[s.securitySub, { color: appTheme.colors.subtle }]}>Add another check before sign-in.</Text>
        </View>
        <Switch
          value={Boolean(security?.twoFactorEnabled)}
          onValueChange={onTwoFactor}
          disabled={saving}
          trackColor={{ false: appTheme.colors.border, true: Colors.primaryBorder }}
          thumbColor={security?.twoFactorEnabled ? Colors.primary : appTheme.colors.raised}
        />
      </View>
      <SecondaryButton label="Request Password Reset" onPress={onPasswordReset} />
      <SecondaryButton
        label={security?.dataExportPending ? 'Data Export Queued' : 'Export My Data'}
        onPress={onDataExport}
        disabled={saving || Boolean(security?.dataExportPending)}
      />
    </FormModal>
  );
}

function ThemeModal({
  visible,
  mode,
  onClose,
  onSelect,
}: {
  visible: boolean;
  mode: AppThemeMode;
  onClose: () => void;
  onSelect: (mode: AppThemeMode) => void;
}) {
  const appTheme = useAppTheme();
  const options: Array<{ mode: AppThemeMode; title: string; subtitle: string }> = [
    { mode: 'system', title: 'System', subtitle: 'Follow your phone theme.' },
    { mode: 'light', title: 'Light', subtitle: 'Bright interface for daytime use.' },
    { mode: 'dark', title: 'Dark', subtitle: 'Low-light interface across Vyom.' },
  ];

  return (
    <FormModal visible={visible} title="App Theme" onClose={onClose}>
      {options.map((option) => {
        const selected = option.mode === mode;
        return (
          <TouchableOpacity
            key={option.mode}
            style={[
              s.themeOption,
              { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border },
              selected && s.themeOptionSelected,
              selected && { backgroundColor: appTheme.colors.primarySoft },
            ]}
            onPress={() => onSelect(option.mode)}
            activeOpacity={0.82}
          >
            <View>
              <Text style={[s.themeOptionTitle, { color: appTheme.colors.text }]}>{option.title}</Text>
              <Text style={[s.themeOptionSub, { color: appTheme.colors.muted }]}>{option.subtitle}</Text>
            </View>
            <View style={[s.themeRadio, { borderColor: appTheme.colors.border }, selected && s.themeRadioSelected]}>
              {selected ? <View style={s.themeRadioDot} /> : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </FormModal>
  );
}

function DetailSheet({
  visible,
  title,
  sheet,
  dashboard,
  onClose,
}: {
  visible: boolean;
  title: string;
  sheet: Sheet;
  dashboard: AccountDashboard | null;
  onClose: () => void;
}) {
  const appTheme = useAppTheme();
  const orders = sheet === 'history' ? dashboard?.account.purchaseHistory ?? [] : dashboard?.shopping.orders ?? [];
  return (
    <FormModal visible={visible} title={title} onClose={onClose}>
      {sheet === 'orders' || sheet === 'history' ? (
        orders.length ? orders.map((order) => <OrderLine key={order.id} order={order} />) : <EmptyLine text="No orders yet." />
      ) : null}
      {sheet === 'wishlist' ? <EmptyLine text={`${dashboard?.stats.wishlist ?? 0} saved items are waiting in your wishlist.`} /> : null}
      {sheet === 'addresses' ? (
        dashboard?.shopping.addresses.length ? dashboard.shopping.addresses.map((address) => (
          <View key={address.id} style={[s.addressLine, { backgroundColor: appTheme.colors.input }]}>
            <Text style={[s.orderTitle, { color: appTheme.colors.text }]}>{address.label}{address.isDefault ? ' · Default' : ''}</Text>
            <Text style={[s.orderMeta, { color: appTheme.colors.subtle }]}>{[address.line1, address.city, address.state, address.postalCode].filter(Boolean).join(', ')}</Text>
          </View>
        )) : <EmptyLine text="No saved addresses yet." />
      ) : null}
      {sheet === 'plus' ? (
        <View style={[s.plusBox, { backgroundColor: appTheme.isDark ? 'rgba(217,119,6,0.14)' : Colors.warningBg }]}>
          <Text style={s.plusTitle}>Vyapari Plus</Text>
          <Text style={[s.plusText, { color: appTheme.colors.muted }]}>Exclusive deals, free delivery windows, priority returns, and early access to local drops.</Text>
          <PrimaryButton label="Join Waitlist" onPress={onClose} />
        </View>
      ) : null}
      {sheet === 'policies' ? (
        <>
          {(dashboard?.feedback.policies ?? []).map((policy) => (
            <View key={policy.title} style={[s.policyLine, { backgroundColor: appTheme.colors.input }]}>
              <Text style={[s.orderTitle, { color: appTheme.colors.text }]}>{policy.title}</Text>
              <Text style={[s.orderMeta, { color: appTheme.colors.subtle }]}>Version {policy.version}</Text>
            </View>
          ))}
          <Text style={[s.legalText, { color: appTheme.colors.muted }]}>Vyapari uses Expo, React Native, Supabase client libraries, Axios, Zustand, and React Navigation compatible packages.</Text>
        </>
      ) : null}
    </FormModal>
  );
}

function EmptyLine({ text }: { text: string }) {
  const appTheme = useAppTheme();
  return (
    <View style={[s.emptyLine, { backgroundColor: appTheme.colors.input }]}>
      <Text style={[s.emptyLineText, { color: appTheme.colors.muted }]}>{text}</Text>
    </View>
  );
}

function FormModal({ visible, title, children, onClose }: { visible: boolean; title: string; children: React.ReactNode; onClose: () => void }) {
  const appTheme = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalOverlay}>
        <TouchableOpacity style={s.modalShade} activeOpacity={1} onPress={onClose} />
        <View style={[s.modalCard, { backgroundColor: appTheme.colors.surface }]}>
          <View style={s.modalHeader}>
            <Text style={[s.modalTitle, { color: appTheme.colors.text }]}>{title}</Text>
            <TouchableOpacity style={[s.closeButton, { backgroundColor: appTheme.colors.input }]} onPress={onClose} activeOpacity={0.8}>
              <Text style={[s.closeText, { color: appTheme.colors.muted }]}>x</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.modalBody}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  multiline,
  secureTextEntry,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
  multiline?: boolean;
  secureTextEntry?: boolean;
}) {
  const appTheme = useAppTheme();
  return (
    <View style={s.field}>
      <Text style={[s.fieldLabel, { color: appTheme.colors.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        style={[s.input, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border, color: appTheme.colors.text }, multiline && s.inputMultiline]}
        placeholderTextColor={appTheme.colors.subtle}
      />
    </View>
  );
}

function PrimaryButton({ label, loading, onPress }: { label: string; loading?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[s.primaryButton, loading && s.disabled]} onPress={onPress} disabled={loading} activeOpacity={0.82}>
      {loading ? <ActivityIndicator color={Colors.white} /> : <Text style={s.primaryButtonText}>{label}</Text>}
    </TouchableOpacity>
  );
}

function SecondaryButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  const appTheme = useAppTheme();
  return (
    <TouchableOpacity style={[s.secondaryButton, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border }, disabled && s.disabled]} onPress={onPress} disabled={disabled} activeOpacity={0.82}>
      <Text style={[s.secondaryButtonText, { color: appTheme.colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingBottom: 110 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing[3] },
  centerText: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '700' },
  hero: {
    height: 206,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    padding: Spacing[4],
    marginBottom: Spacing[4],
    marginHorizontal: Spacing[4],
    marginTop: Spacing[4],
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 0,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginBottom: Spacing[4] },
  avatarRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  avatarText: { color: Colors.white, fontSize: FontSize.xl, fontWeight: '900' },
  heroCopy: { flex: 1 },
  heroName: { color: Colors.white, fontSize: FontSize.lg, fontWeight: '900' },
  heroMeta: { color: 'rgba(255,255,255,0.86)', fontSize: FontSize.xs, fontWeight: '700', marginTop: 2 },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  editButton: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.36)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: 8,
  },
  editText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  viewProfileButton: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: 8,
  },
  viewProfileText: { color: Colors.primary, fontSize: FontSize.xs, fontWeight: '900' },
  statsStrip: {
    flexDirection: 'row',
    minHeight: 58,
  },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing[2] },
  statValue: { color: Colors.white, fontSize: FontSize.base, fontWeight: '900' },
  statLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  errorBox: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorBorder,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing[3],
    marginBottom: Spacing[3],
    marginHorizontal: Spacing[4],
  },
  errorText: { color: Colors.error, fontSize: FontSize.sm, fontWeight: '800' },
  retryText: { color: Colors.primary, fontSize: FontSize.xs, fontWeight: '900', marginTop: 4 },
  sectionCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    marginBottom: Spacing[3],
    marginHorizontal: Spacing[4],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionLabel: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: Spacing[1],
    paddingHorizontal: Spacing[2],
  },
  row: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    paddingHorizontal: 0,
  },
  iconBubble: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing[3],
  },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  rowTitle: { color: Colors.textPrimary, fontSize: FontSize.base, fontWeight: '900', flexShrink: 1 },
  rowSubtitle: { color: Colors.textTertiary, fontSize: FontSize.sm, fontWeight: '700', marginTop: 2 },
  chevron: { color: Colors.textTertiary, fontSize: FontSize.lg, fontWeight: '500', marginLeft: Spacing[2] },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
  },
  badgeText: { color: Colors.white, fontSize: 9, fontWeight: '900' },
  logoutButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    marginTop: Spacing[1],
    marginHorizontal: Spacing[4],
  },
  logoutText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '900' },
  logoutConfirmText: { fontSize: FontSize.sm, fontWeight: '700', lineHeight: 20 },
  disabled: { opacity: 0.6 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,15,26,0.35)' },
  modalCard: {
    maxHeight: '86%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: Spacing[4],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[2],
  },
  modalTitle: { color: Colors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: Colors.textSecondary, fontSize: FontSize.base, fontWeight: '900' },
  modalBody: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[8], gap: Spacing[3] },
  field: { gap: Spacing[1] },
  fieldLabel: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '900' },
  input: {
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.gray50,
    paddingHorizontal: Spacing[3],
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  inputMultiline: { minHeight: 82, paddingTop: Spacing[3], textAlignVertical: 'top' },
  primaryButton: {
    minHeight: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
  },
  primaryButtonText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900' },
  secondaryButton: {
    minHeight: 46,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray50,
    borderWidth: 1,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
  },
  secondaryButtonText: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing[2] },
  steps: { flexDirection: 'row', gap: Spacing[2], marginBottom: Spacing[1] },
  stepDot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.gray200 },
  stepDotActive: { backgroundColor: Colors.primary },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[4],
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.gray50,
  },
  securityTitle: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  securitySub: { color: Colors.textTertiary, fontSize: FontSize.xs, fontWeight: '700', marginTop: 3 },
  themeOption: {
    minHeight: 72,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.gray50,
    padding: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[3],
  },
  themeOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  themeOptionTitle: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  themeOptionSub: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '700', marginTop: 3 },
  themeRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeRadioSelected: { borderColor: Colors.primary },
  themeRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  orderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[3],
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.gray50,
  },
  orderTitle: { color: Colors.textPrimary, fontSize: FontSize.sm, fontWeight: '900' },
  orderMeta: { color: Colors.textTertiary, fontSize: FontSize.xs, fontWeight: '700', marginTop: 3 },
  orderTotal: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '900' },
  addressLine: { padding: Spacing[3], borderRadius: Radius.md, backgroundColor: Colors.gray50 },
  emptyLine: { minHeight: 88, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md, backgroundColor: Colors.gray50, padding: Spacing[4] },
  emptyLineText: { color: Colors.textSecondary, textAlign: 'center', fontSize: FontSize.sm, fontWeight: '800' },
  plusBox: { gap: Spacing[3], padding: Spacing[4], borderRadius: Radius.md, backgroundColor: Colors.warningBg },
  plusTitle: { color: Colors.warning, fontSize: FontSize.lg, fontWeight: '900' },
  plusText: { color: Colors.textSecondary, fontSize: FontSize.sm, lineHeight: 20, fontWeight: '700' },
  policyLine: { padding: Spacing[3], borderRadius: Radius.md, backgroundColor: Colors.gray50 },
  legalText: { color: Colors.textSecondary, fontSize: FontSize.xs, lineHeight: 18, fontWeight: '700' },
});
