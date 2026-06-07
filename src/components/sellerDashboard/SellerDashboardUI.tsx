import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  ColorSchemeName,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { FontSize, Radius, Spacing } from '@/constants';
import { ChartPoint, SellerMetric, SellerThemeMode } from '@/types/sellerDashboard.types';

export type SellerNavKey = 'home' | 'orders' | 'products' | 'analytics' | 'more';
export type SellerIconName =
  | 'home'
  | 'orders'
  | 'products'
  | 'analytics'
  | 'more'
  | 'bell'
  | 'plus'
  | 'search'
  | 'filter'
  | 'wallet'
  | 'review'
  | 'refund'
  | 'settings'
  | 'chat'
  | 'truck'
  | 'download'
  | 'trash'
  | 'edit'
  | 'check';

export type SellerTheme = ReturnType<typeof getSellerTheme>;

export const getSellerTheme = (mode: SellerThemeMode, systemScheme: ColorSchemeName) => {
  const dark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  return {
    dark,
    background: dark ? '#080A0F' : '#F7F8FB',
    surface: dark ? '#121720' : '#FFFFFF',
    raised: dark ? '#19202C' : '#FFFFFF',
    text: dark ? '#F7FAFC' : '#111827',
    muted: dark ? '#A7B0C0' : '#6B7280',
    subtle: dark ? '#313948' : '#E6EAF0',
    hairline: dark ? '#252C38' : '#E8ECF2',
    primary: '#FF4D6D',
    primarySoft: dark ? 'rgba(255,77,109,0.18)' : '#FFF0F3',
    green: '#1CA97A',
    greenSoft: dark ? 'rgba(28,169,122,0.16)' : '#EAFBF4',
    blue: '#2088FF',
    blueSoft: dark ? 'rgba(32,136,255,0.16)' : '#EDF6FF',
    amber: '#F59E0B',
    amberSoft: dark ? 'rgba(245,158,11,0.16)' : '#FFF7E6',
    purple: '#8B5CF6',
    purpleSoft: dark ? 'rgba(139,92,246,0.16)' : '#F3EEFF',
    slate: dark ? '#8892A6' : '#475569',
    slateSoft: dark ? 'rgba(136,146,166,0.16)' : '#EEF2F7',
    danger: '#EF4444',
    dangerSoft: dark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
    shadow: dark ? 'rgba(0,0,0,0.25)' : 'rgba(15,23,42,0.08)',
    overlay: dark ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.42)',
  };
};

export const formatCurrency = (value: number) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const formatCompact = (value: number) => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
};

export const timeAgo = (iso: string) => {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export function SellerIcon({ name, color, size = 22 }: { name: SellerIconName; color: string; size?: number }) {
  const common = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' ? <G {...common}><Rect x="4" y="5" width="7" height="7" rx="2" /><Rect x="13" y="5" width="7" height="7" rx="2" /><Rect x="4" y="14" width="7" height="5" rx="2" /><Rect x="13" y="14" width="7" height="5" rx="2" /></G> : null}
      {name === 'orders' ? <G {...common}><Path d="M6 7h12l-1 13H7L6 7Z" /><Path d="M9 7a3 3 0 0 1 6 0" /><Path d="M9 12h6" /></G> : null}
      {name === 'products' ? <G {...common}><Path d="M4 8 12 4l8 4-8 4-8-4Z" /><Path d="M4 8v8l8 4 8-4V8" /><Path d="M12 12v8" /></G> : null}
      {name === 'analytics' ? <G {...common}><Path d="M5 19V9" /><Path d="M12 19V5" /><Path d="M19 19v-7" /><Path d="M3 19h18" /></G> : null}
      {name === 'more' ? <G fill={color}><Circle cx="6" cy="12" r="1.8" /><Circle cx="12" cy="12" r="1.8" /><Circle cx="18" cy="12" r="1.8" /></G> : null}
      {name === 'bell' ? <G {...common}><Path d="M18 9a6 6 0 1 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9Z" /><Path d="M9.8 21h4.4" /></G> : null}
      {name === 'plus' ? <G {...common}><Path d="M12 5v14" /><Path d="M5 12h14" /></G> : null}
      {name === 'search' ? <G {...common}><Circle cx="10.5" cy="10.5" r="6" /><Path d="m16 16 4 4" /></G> : null}
      {name === 'filter' ? <G {...common}><Path d="M4 6h16" /><Path d="M7 12h10" /><Path d="M10 18h4" /></G> : null}
      {name === 'wallet' ? <G {...common}><Rect x="3" y="6" width="18" height="13" rx="3" /><Path d="M16 12h4v4h-4a2 2 0 0 1 0-4Z" /></G> : null}
      {name === 'review' ? <G {...common}><Path d="M5 5h14v10H8l-3 4V5Z" /><Path d="m9 10 2 2 4-4" /></G> : null}
      {name === 'refund' ? <G {...common}><Path d="M6 8h9a4 4 0 1 1 0 8H8" /><Path d="M9 5 6 8l3 3" /></G> : null}
      {name === 'settings' ? <G {...common}><Circle cx="12" cy="12" r="3" /><Path d="M12 3v3" /><Path d="M12 18v3" /><Path d="M3 12h3" /><Path d="M18 12h3" /><Path d="m5.6 5.6 2.1 2.1" /><Path d="m16.3 16.3 2.1 2.1" /><Path d="m18.4 5.6-2.1 2.1" /><Path d="m7.7 16.3-2.1 2.1" /></G> : null}
      {name === 'chat' ? <G {...common}><Path d="M5 6h14v9H9l-4 4V6Z" /><Path d="M9 10h6" /></G> : null}
      {name === 'truck' ? <G {...common}><Path d="M3 7h11v9H3z" /><Path d="M14 10h4l3 3v3h-7z" /><Circle cx="7" cy="18" r="2" /><Circle cx="17" cy="18" r="2" /></G> : null}
      {name === 'download' ? <G {...common}><Path d="M12 4v10" /><Path d="m8 10 4 4 4-4" /><Path d="M5 20h14" /></G> : null}
      {name === 'trash' ? <G {...common}><Path d="M5 7h14" /><Path d="M9 7V5h6v2" /><Path d="M8 7l1 13h6l1-13" /></G> : null}
      {name === 'edit' ? <G {...common}><Path d="M4 16.5V20h3.5L18 9.5 14.5 6 4 16.5Z" /><Path d="m13.5 7 3.5 3.5" /></G> : null}
      {name === 'check' ? <Path d="m5 12 4 4L19 6" {...common} /> : null}
    </Svg>
  );
}

export function FadeInView({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, delay, useNativeDriver: true, speed: 14, bounciness: 5 }),
    ]).start();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

export function SectionHeader({ title, action, onAction, theme }: { title: string; action?: string; onAction?: () => void; theme: SellerTheme }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={onAction} activeOpacity={0.78}>
          <Text style={[styles.sectionAction, { color: theme.primary }]}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function MetricCard({ metric, theme, index }: { metric: SellerMetric; theme: SellerTheme; index: number }) {
  const tone = toneColors(metric.tone, theme);
  return (
    <FadeInView delay={index * 40} style={[styles.metricCard, { backgroundColor: theme.surface, borderColor: theme.hairline, shadowColor: theme.shadow }]}>
      <View style={[styles.metricBadge, { backgroundColor: tone.soft }]}>
        <Text style={[styles.metricBadgeText, { color: tone.color }]}>{metric.trend >= 0 ? '+' : ''}{metric.trend}%</Text>
      </View>
      <Text style={[styles.metricValue, { color: theme.text }]} numberOfLines={1}>{metric.value}</Text>
      <Text style={[styles.metricLabel, { color: theme.muted }]} numberOfLines={1}>{metric.label}</Text>
      <Text style={[styles.metricHelper, { color: tone.color }]} numberOfLines={1}>{metric.helper}</Text>
    </FadeInView>
  );
}

export function SellerBottomNav({
  active,
  unread,
  theme,
  onChange,
}: {
  active: SellerNavKey;
  unread: number;
  theme: SellerTheme;
  onChange: (key: SellerNavKey) => void;
}) {
  const items: Array<{ key: SellerNavKey; label: string; icon: SellerIconName }> = [
    { key: 'home', label: 'Home', icon: 'home' },
    { key: 'orders', label: 'Orders', icon: 'orders' },
    { key: 'products', label: 'Products', icon: 'products' },
    { key: 'analytics', label: 'Analytics', icon: 'analytics' },
    { key: 'more', label: 'More', icon: 'more' },
  ];

  return (
    <View style={[styles.bottomNav, { backgroundColor: theme.surface, borderColor: theme.hairline, shadowColor: theme.shadow }]}>
      {items.map((item) => {
        const focused = item.key === active;
        return (
          <TouchableOpacity key={item.key} style={styles.navItem} onPress={() => onChange(item.key)} activeOpacity={0.78}>
            <View style={[styles.navIconWrap, focused && { backgroundColor: theme.primarySoft }]}>
              <SellerIcon name={item.icon} color={focused ? theme.primary : theme.muted} size={20} />
              {item.key === 'more' && unread > 0 ? (
                <View style={[styles.navBadge, { backgroundColor: theme.primary }]}>
                  <Text style={styles.navBadgeText}>{unread > 9 ? '9+' : unread}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.navLabel, { color: focused ? theme.primary : theme.muted }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function LineChart({
  data,
  metric = 'sales',
  theme,
  height = 176,
}: {
  data: ChartPoint[];
  metric?: keyof Pick<ChartPoint, 'sales' | 'orders' | 'customers' | 'conversion' | 'refunds' | 'cancellations'>;
  theme: SellerTheme;
  height?: number;
}) {
  const width = 320;
  const padding = 22;
  const values = data.map((point) => Number(point[metric] ?? 0));
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const points = values.map((value, index) => {
    const x = padding + (index * (width - padding * 2)) / Math.max(values.length - 1, 1);
    const y = padding + ((max - value) / range) * (height - padding * 2);
    return { x, y };
  });
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {[0, 1, 2].map((line) => (
        <Path key={line} d={`M ${padding} ${padding + line * 58} H ${width - padding}`} stroke={theme.hairline} strokeWidth={1} />
      ))}
      <Path d={path} stroke={theme.primary} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point, index) => (
        <G key={`${point.x}-${index}`}>
          <Circle cx={point.x} cy={point.y} r={4} fill={theme.surface} stroke={theme.primary} strokeWidth={2} />
          <SvgText x={point.x} y={height - 5} fontSize="9" textAnchor="middle" fill={theme.muted}>{data[index].label}</SvgText>
        </G>
      ))}
    </Svg>
  );
}

export function BarChart({ data, theme, height = 174 }: { data: ChartPoint[]; theme: SellerTheme; height?: number }) {
  const width = 320;
  const padding = 24;
  const values = data.map((point) => point.orders);
  const max = Math.max(...values, 1);
  const slot = (width - padding * 2) / data.length;

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {data.map((point, index) => {
        const barHeight = (point.orders / max) * (height - padding * 2 - 14);
        const x = padding + index * slot + slot * 0.2;
        const y = height - padding - barHeight;
        return (
          <G key={point.label}>
            <Rect x={x} y={y} width={slot * 0.6} height={barHeight} rx={5} fill={index % 2 ? theme.blue : theme.green} opacity={0.9} />
            <SvgText x={x + slot * 0.3} y={height - 5} fontSize="9" textAnchor="middle" fill={theme.muted}>{point.label}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

export function DonutChart({ values, theme }: { values: Array<{ label: string; value: number; color: string }>; theme: SellerTheme }) {
  const total = values.reduce((sum, value) => sum + value.value, 0) || 1;
  let offset = 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={styles.donutRow}>
      <Svg width={116} height={116} viewBox="0 0 116 116">
        <Circle cx="58" cy="58" r={radius} stroke={theme.hairline} strokeWidth="16" fill="none" />
        {values.map((item) => {
          const dash = (item.value / total) * circumference;
          const circle = (
            <Circle
              key={item.label}
              cx="58"
              cy="58"
              r={radius}
              stroke={item.color}
              strokeWidth="16"
              fill="none"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              transform="rotate(-90 58 58)"
            />
          );
          offset += dash;
          return circle;
        })}
        <SvgText x="58" y="55" textAnchor="middle" fontSize="16" fontWeight="800" fill={theme.text}>{total}</SvgText>
        <SvgText x="58" y="72" textAnchor="middle" fontSize="10" fill={theme.muted}>orders</SvgText>
      </Svg>
      <View style={styles.donutLegend}>
        {values.map((item) => (
          <View key={item.label} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={[styles.legendText, { color: theme.muted }]}>{item.label}</Text>
            <Text style={[styles.legendValue, { color: theme.text }]}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function StatusPill({ label, tone, theme }: { label: string; tone: 'good' | 'warn' | 'danger' | 'info' | 'muted'; theme: SellerTheme }) {
  const palette = {
    good: [theme.greenSoft, theme.green],
    warn: [theme.amberSoft, theme.amber],
    danger: [theme.dangerSoft, theme.danger],
    info: [theme.blueSoft, theme.blue],
    muted: [theme.slateSoft, theme.slate],
  } as const;
  const [bg, fg] = palette[tone];
  return (
    <View style={[styles.statusPill, { backgroundColor: bg }]}>
      <Text style={[styles.statusText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function SegmentedControl<T extends string>({
  values,
  active,
  theme,
  onChange,
}: {
  values: Array<{ key: T; label: string }>;
  active: T;
  theme: SellerTheme;
  onChange: (key: T) => void;
}) {
  return (
    <View style={[styles.segment, { backgroundColor: theme.dark ? '#0D121A' : '#EEF2F7' }]}>
      {values.map((value) => {
        const selected = value.key === active;
        return (
          <TouchableOpacity
            key={value.key}
            style={[styles.segmentItem, selected && { backgroundColor: theme.surface }]}
            onPress={() => onChange(value.key)}
            activeOpacity={0.78}
          >
            <Text style={[styles.segmentLabel, { color: selected ? theme.text : theme.muted }]}>{value.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function EmptyState({ title, subtitle, icon, theme }: { title: string; subtitle: string; icon: SellerIconName; theme: SellerTheme }) {
  return (
    <View style={[styles.empty, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}>
        <SellerIcon name={icon} color={theme.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.emptySubtitle, { color: theme.muted }]}>{subtitle}</Text>
    </View>
  );
}

export function SkeletonDashboard({ theme }: { theme: SellerTheme }) {
  const opacity = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <View style={{ gap: Spacing[3], padding: Spacing[4] }}>
      {[120, 86, 86, 220, 140].map((height, index) => (
        <Animated.View
          key={index}
          style={{
            height,
            opacity,
            borderRadius: Radius.lg,
            backgroundColor: theme.dark ? '#1A2230' : '#E9EDF3',
          }}
        />
      ))}
    </View>
  );
}

const toneColors = (tone: SellerMetric['tone'], theme: SellerTheme) => {
  const map = {
    rose: { color: theme.primary, soft: theme.primarySoft },
    blue: { color: theme.blue, soft: theme.blueSoft },
    green: { color: theme.green, soft: theme.greenSoft },
    amber: { color: theme.amber, soft: theme.amberSoft },
    purple: { color: theme.purple, soft: theme.purpleSoft },
    slate: { color: theme.slate, soft: theme.slateSoft },
  };
  return map[tone];
};

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '900' },
  sectionAction: { fontSize: FontSize.sm, fontWeight: '900' },
  metricCard: {
    width: '48%',
    minHeight: 124,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 2,
  },
  metricBadge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: 4,
    marginBottom: Spacing[3],
  },
  metricBadgeText: { fontSize: 10, fontWeight: '900' },
  metricValue: { fontSize: FontSize.xl, fontWeight: '900' },
  metricLabel: { fontSize: FontSize.xs, fontWeight: '800', marginTop: 3 },
  metricHelper: { fontSize: FontSize.xs, fontWeight: '800', marginTop: Spacing[2] },
  bottomNav: {
    position: 'absolute',
    left: Spacing[3],
    right: Spacing[3],
    bottom: Spacing[3],
    height: 72,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[2],
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 12,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navIconWrap: {
    width: 38,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: { fontSize: 10, fontWeight: '900' },
  navBadge: {
    position: 'absolute',
    top: -2,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  navBadgeText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900' },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  donutLegend: { flex: 1, gap: Spacing[2] },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { flex: 1, fontSize: FontSize.xs, fontWeight: '800' },
  legendValue: { fontSize: FontSize.xs, fontWeight: '900' },
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: 5,
  },
  statusText: { fontSize: 10, fontWeight: '900', textTransform: 'capitalize' },
  segment: {
    minHeight: 42,
    borderRadius: Radius.full,
    padding: 4,
    flexDirection: 'row',
  },
  segmentItem: {
    flex: 1,
    minHeight: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[2],
  },
  segmentLabel: { fontSize: FontSize.xs, fontWeight: '900' },
  empty: {
    minHeight: 176,
    borderWidth: 1,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[3],
  },
  emptyTitle: { fontSize: FontSize.base, fontWeight: '900', textAlign: 'center' },
  emptySubtitle: { fontSize: FontSize.sm, fontWeight: '700', textAlign: 'center', marginTop: Spacing[1], lineHeight: 19 },
});
