import React, { useCallback, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { cartService } from '@/services/cartService';
import { useSquadDealFireCount } from '@/store/squadDealsStore';
import { useAppTheme } from '@/store/themeStore';

interface AppHeaderProps {
  cartCount?: number;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: () => void;
}

const cartIcon = require('../../../assets/cart.png');

const CartIcon: React.FC<{ count?: number; tintColor: string }> = ({ count = 0, tintColor }) => (
  <View style={icon.cartWrap}>
    <Image source={cartIcon} style={[icon.cartImage, { tintColor }]} resizeMode="contain" />
    {count > 0 && (
      <View style={icon.badge}>
        <Text style={icon.badgeText}>{count}</Text>
      </View>
    )}
  </View>
);

const FireDealIcon: React.FC<{ count?: number }> = ({ count = 0 }) => (
  <View style={icon.fireWrap}>
    <View style={icon.fireOuter} />
    <View style={icon.fireInner} />
    {count > 0 && (
      <View style={icon.dealBadge}>
        <Text style={icon.badgeText}>{count > 9 ? '9+' : count}</Text>
      </View>
    )}
  </View>
);

const CameraIcon: React.FC<{ color: string }> = ({ color }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24">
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

const AppHeader: React.FC<AppHeaderProps> = ({
  cartCount,
  searchValue = '',
  onSearchChange,
  onSearchSubmit,
}) => {
  const router = useRouter();
  const appTheme = useAppTheme();
  const fireCount = useSquadDealFireCount();
  const [fetchedCartCount, setFetchedCartCount] = useState(0);
  const displayCartCount = cartCount ?? fetchedCartCount;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      if (cartCount !== undefined) return () => {
        alive = false;
      };

      cartService.getCartCount().then((count) => {
        if (alive) setFetchedCartCount(count);
      });

      return () => {
        alive = false;
      };
    }, [cartCount]),
  );

  return (
    <View style={[styles.container, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
      <Text style={styles.logo}>vyom</Text>

      <View style={[styles.searchBar, { backgroundColor: appTheme.colors.input, borderColor: appTheme.colors.border }]}>
        <Text style={[styles.searchIcon, { color: appTheme.colors.subtle }]}>⌕</Text>
        <TextInput
          value={searchValue}
          onChangeText={onSearchChange}
          onSubmitEditing={onSearchSubmit}
          placeholder="Search products"
          placeholderTextColor={appTheme.colors.subtle}
          returnKeyType="search"
          style={[styles.searchInput, { color: appTheme.colors.text }]}
        />
      </View>

      <TouchableOpacity
        style={[styles.iconBtn, styles.visualBtn]}
        accessibilityLabel="Search by image"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => router.push('/visual-search')}
      >
        <CameraIcon color={Colors.primary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.iconBtn, styles.dealBtn]}
        accessibilityLabel="Open squad deals"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => router.push('/(tabs)/squad-deals')}
      >
        <FireDealIcon count={fireCount} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconBtn}
        accessibilityLabel="Open cart"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => router.push('/cart')}
      >
        <CartIcon count={displayCartCount} tintColor={appTheme.colors.text} />
      </TouchableOpacity>
    </View>
  );
};

const icon = StyleSheet.create({
  cartWrap: { width: 30, height: 30, position: 'relative' },
  cartImage: {
    width: 25,
    height: 25,
    marginTop: 3,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: Colors.white },
  fireWrap: {
    width: 30,
    height: 30,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fireOuter: {
    width: 16,
    height: 22,
    borderRadius: 10,
    backgroundColor: Colors.amber,
    transform: [{ rotate: '28deg' }],
  },
  fireInner: {
    position: 'absolute',
    bottom: 5,
    width: 8,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    transform: [{ rotate: '18deg' }],
  },
  dealBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
});

const styles = StyleSheet.create({
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    borderBottomWidth: 1,
    gap: Spacing[3],
  },
  logo: {
    fontSize: FontSize.xl,
    fontWeight: '900',
    fontStyle: 'italic',
    color: Colors.primary,
    letterSpacing: -1,
  },
  searchBar: {
    flex: 1,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  searchIcon: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  iconBtn: {
    padding: Spacing[1],
  },
  dealBtn: {
    borderRadius: Radius.full,
    backgroundColor: Colors.amberBg,
  },
  visualBtn: {
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
  },
});

export default AppHeader;

