import React, { useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Platform,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSize, Spacing, Shadow, Radius } from '@/constants';
import { useUser } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';

// ─── Tab icons (pure RN shapes — no external icon lib needed) ─────────────────
const HomeIcon: React.FC<{ active: boolean; color: string }> = ({ active, color }) => (
  <View style={tabIcon.grid}>
    {[0,1,2,3].map(i => (
      <View
        key={i}
        style={[tabIcon.cell, { backgroundColor: color }, active && tabIcon.cellActive]}
      />
    ))}
  </View>
);

const FeedIcon: React.FC<{ active: boolean; color: string }> = ({ active, color }) => (
  <View style={tabIcon.feedWrap}>
    {[14, 10, 7].map((w, i) => (
      <View key={i} style={[tabIcon.feedLine, { width: w, backgroundColor: color }, active && tabIcon.feedLineActive]} />
    ))}
  </View>
);

const InboxIcon: React.FC<{ active: boolean; color: string }> = ({ active, color }) => (
  <View style={tabIcon.inboxWrap}>
    <View style={[tabIcon.inboxBox, { borderColor: color }, active && tabIcon.inboxActive]} />
    <View style={[tabIcon.inboxFlap, { borderTopColor: color }, active && tabIcon.inboxFlapActive]} />
  </View>
);

const SettingsIcon: React.FC<{ active: boolean; color: string }> = ({ active, color }) => (
  <View style={tabIcon.settingsWrap}>
    <View style={[tabIcon.settingsCircle, { borderColor: color }, active && tabIcon.settingsActive]} />
    {[0, 45, 90, 135].map(r => (
      <View key={r} style={[tabIcon.settingsTick, { backgroundColor: color, transform: [{ rotate: `${r}deg` }] }, active && tabIcon.settingsTickActive]} />
    ))}
  </View>
);

const tabIcon = StyleSheet.create({
  // Home — 2×2 grid
  grid:      { width: 20, height: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 2.5 },
  cell:      { width: 8, height: 8, borderRadius: 2, backgroundColor: Colors.gray400 },
  cellActive:{ backgroundColor: Colors.primary },
  // Feed — 3 lines
  feedWrap: { gap: 3.5, alignItems: 'flex-start' },
  feedLine: { height: 2, borderRadius: 1, backgroundColor: Colors.gray400 },
  feedLineActive: { backgroundColor: Colors.primary },
  // Inbox — chat bubble
  inboxWrap:   { width: 20, height: 18, position: 'relative' },
  inboxBox:    { width: 20, height: 15, borderWidth: 1.8, borderColor: Colors.gray400, borderRadius: 5 },
  inboxActive: { borderColor: Colors.primary },
  inboxFlap:   {
    position: 'absolute', bottom: 0, left: 4,
    width: 0, height: 0,
    borderLeftWidth: 4, borderLeftColor: 'transparent',
    borderRightWidth: 4, borderRightColor: 'transparent',
    borderTopWidth: 5, borderTopColor: Colors.gray400,
  },
  inboxFlapActive: { borderTopColor: Colors.primary },
  // Settings — gear
  settingsWrap:   { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  settingsCircle: {
    width: 10, height: 10, borderRadius: 5,
    borderWidth: 2, borderColor: Colors.gray400,
  },
  settingsActive: { borderColor: Colors.primary },
  settingsTick:   {
    position: 'absolute', width: 2, height: 6,
    backgroundColor: Colors.gray400, borderRadius: 1, top: 0,
  },
  settingsTickActive: { backgroundColor: Colors.primary },
});

// ─── Tab definition ────────────────────────────────────────────────────────────
const TAB_CONFIG = [
  { name: 'index',    label: 'Home',     Icon: HomeIcon    },
  { name: 'feed',     label: 'Feed',     Icon: FeedIcon    },
  { name: 'fab',      label: '',         Icon: null        },   // FAB placeholder
  { name: 'inbox',    label: 'Inbox',    Icon: InboxIcon   },
  { name: 'settings', label: 'Settings', Icon: SettingsIcon},
];

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const insets  = useSafeAreaInsets();
  const fabScale = useRef(new Animated.Value(1)).current;
  const user = useUser();
  const appTheme = useAppTheme();
  const canCreate = user?.role === 'seller';

  const handleFabPress = () => {
    if (!canCreate) return;
    Animated.sequence([
      Animated.spring(fabScale, { toValue: 0.88, useNativeDriver: true, speed: 40, bounciness: 0 }),
      Animated.spring(fabScale, { toValue: 1,    useNativeDriver: true, speed: 20, bounciness: 8 }),
    ]).start();
    navigation.navigate('create-post' as never);
  };

  const handleTabPress = (routeName: string, isFocused: boolean) => {
    if (!isFocused) navigation.navigate(routeName as never);
  };

  const currentRoute = state.routes[state.index]?.name;
  const tabs = canCreate ? TAB_CONFIG : TAB_CONFIG.filter((tab) => tab.name !== 'fab');

  return (
    <View style={[
      styles.wrapper,
      {
        paddingBottom: insets.bottom > 0 ? insets.bottom : Spacing[2],
        backgroundColor: appTheme.colors.surface,
        borderTopColor: appTheme.colors.border,
      },
    ]}>
      {/* Main tab bar */}
      <View style={styles.bar}>
        {tabs.map((tab) => {
          // FAB slot — centred raised button
          if (tab.name === 'fab') {
            return (
              <View key="fab" style={styles.fabSlot}>
                <Animated.View style={{ transform: [{ scale: fabScale }] }}>
                  <TouchableOpacity
                    style={styles.fab}
                    onPress={handleFabPress}
                    activeOpacity={1}
                  >
                    <View style={styles.fabPlus}>
                      <View style={styles.fabH} />
                      <View style={styles.fabV} />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              </View>
            );
          }

          const { Icon, label, name } = tab;
          const isActive = currentRoute === name;
          const itemColor = isActive ? Colors.primary : appTheme.colors.muted;

          return (
            <TouchableOpacity
              key={name}
              style={styles.tab}
              onPress={() => handleTabPress(name, isActive)}
              activeOpacity={0.7}
            >
              {Icon && <Icon active={isActive} color={itemColor} />}
              <Text style={[styles.tabLabel, { color: itemColor }, isActive && styles.tabLabelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const FAB_SIZE = 58;

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth:   1,
    ...Shadow.md,
  },
  bar: {
    flexDirection:    'row',
    alignItems:       'flex-end',
    paddingTop:       Spacing[2],
    paddingHorizontal: Spacing[2],
    height:           60,
  },
  tab: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'flex-end',
    paddingBottom:  Spacing[1],
    gap:            Spacing[1],
  },
  tabLabel: {
    fontSize:   FontSize.xs,
    fontWeight: '500',
    marginTop:  2,
  },
  tabLabelActive: {
    color:      Colors.primary,
    fontWeight: '700',
  },
  // FAB
  fabSlot: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'flex-end',
    marginBottom:    -10,   // pops above the bar
  },
  fab: {
    width:           FAB_SIZE,
    height:          FAB_SIZE,
    borderRadius:    FAB_SIZE / 2,
    backgroundColor: Colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
    ...Shadow.lg,
  },
  fabPlus: {
    width:    24,
    height:   24,
    position: 'relative',
    alignItems:     'center',
    justifyContent: 'center',
  },
  fabH: {
    position: 'absolute',
    width:    20,
    height:   2.5,
    borderRadius: 2,
    backgroundColor: Colors.white,
  },
  fabV: {
    position: 'absolute',
    width:    2.5,
    height:   20,
    borderRadius: 2,
    backgroundColor: Colors.white,
  },
});

export default CustomTabBar;
