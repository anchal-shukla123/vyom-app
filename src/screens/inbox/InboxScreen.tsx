import React, { memo, useCallback, useRef } from 'react';
import {
  Animated,
  FlatList,
  Image,
  ImageSourcePropType,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants';
import { useInbox, InboxTab } from '@/hooks/useInbox';
import { useAppTheme } from '@/store/themeStore';
import { Alert, Conversation, OrderUpdate } from '@/types/inbox.types';

const CHAT_ICON = require('../../../assets/inbox/chat.png');
const ORDER_ICON = require('../../../assets/inbox/order.png');
const BELL_ICON = require('../../../assets/inbox/notification-bell.png');
const GOLD = '#F59E0B';
const BLUE = '#2563EB';
const GREEN = '#16A34A';

const formatUnreadPreview = (count: number) =>
  count === 1 ? '1 new message' : `${count} new messages`;

const formatTime = (value: string) => {
  const date = new Date(value);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  if (hours < 24) return `${hours}h`;
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const formatAmount = (amount: number) => `Rs ${amount.toLocaleString('en-IN')}`;

const getOrderColor = (status: OrderUpdate['status']) => {
  switch (status) {
    case 'confirmed':
      return GREEN;
    case 'packed':
      return Colors.purple;
    case 'shipped':
      return BLUE;
    case 'out_for_delivery':
      return GOLD;
    case 'delivered':
      return Colors.green;
    case 'cancelled':
      return Colors.error;
    default:
      return Colors.inkLight;
  }
};

const getAlertAppearance = (type: Alert['type'], isDark = false) => {
  switch (type) {
    case 'squad_deal':
      return { accent: '2', color: GOLD, bg: isDark ? 'rgba(245,158,11,0.16)' : '#FFF7E8' };
    case 'order_delivered':
      return { accent: 'OK', color: GREEN, bg: isDark ? 'rgba(22,163,74,0.16)' : '#EEFDF3' };
    case 'price_drop':
      return { accent: 'Rs', color: BLUE, bg: isDark ? 'rgba(37,99,235,0.18)' : '#EEF5FF' };
    case 'live_nearby':
      return { accent: '!', color: Colors.primary, bg: isDark ? 'rgba(255,107,133,0.16)' : '#FFF0F3' };
    case 'order_shipped':
      return { accent: '[]', color: Colors.purple, bg: isDark ? 'rgba(123,97,255,0.18)' : '#F6F2FF' };
    default:
      return { accent: '!', color: Colors.primary, bg: isDark ? 'rgba(255,107,133,0.16)' : '#FFF0F3' };
  }
};

const hashTone = (seed: string) => {
  const tones = ['#FF6B9D', '#7C3AED', '#2ECC71', '#E67E22', '#3498DB', '#E91E63'];
  const index = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length;
  return tones[index];
};

const AppGlyph = ({
  label,
  color,
  size = 13,
}: {
  label: string;
  color: string;
  size?: number;
}) => <Text style={{ color, fontSize: size, fontWeight: '800', lineHeight: size + 2 }}>{label}</Text>;

const InboxIcon = memo(({
  source,
  size = 22,
}: {
  source: ImageSourcePropType;
  size?: number;
}) => <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />);

const Badge = memo(({ count }: { count: number }) => {
  if (count <= 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
});

const TypingDots = memo(() => {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  React.useEffect(() => {
    const animations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 120),
          Animated.timing(dot, { toValue: -4, duration: 220, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 220, useNativeDriver: true }),
          Animated.delay(400),
        ])
      )
    );

    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [dots]);

  return (
    <View style={styles.typingWrap}>
      {dots.map((dot, index) => (
        <Animated.View key={index} style={[styles.typingDot, { transform: [{ translateY: dot }] }]} />
      ))}
    </View>
  );
});

const TabButton = memo(({
  tab,
  label,
  icon,
  active,
  unread,
  onPress,
}: {
  tab: InboxTab;
  label: string;
  icon: ImageSourcePropType;
  active: boolean;
  unread: number;
  onPress: (tab: InboxTab) => void;
}) => {
  const appTheme = useAppTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => onPress(tab)}
      style={[
        styles.tabButton,
        active && styles.tabButtonActive,
        active && { backgroundColor: appTheme.isDark ? appTheme.colors.raised : Colors.white },
      ]}
    >
      <InboxIcon source={icon} size={16} />
      <Text style={[styles.tabButtonText, { color: appTheme.isDark && !active ? appTheme.colors.muted : Colors.white }, active && styles.tabButtonTextActive]}>{label}</Text>
      {unread > 0 ? (
        <View style={[styles.tabMiniBadge, active && styles.tabMiniBadgeActive]}>
          <Text style={[styles.tabMiniBadgeText, active && styles.tabMiniBadgeTextActive]}>
            {unread > 9 ? '9+' : unread}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
});

const ConversationCard = memo(({
  item,
  onPress,
}: {
  item: Conversation;
  onPress: (item: Conversation) => void;
}) => {
  const appTheme = useAppTheme();
  const unread = item.unreadCount > 0;

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[
        styles.conversationCard,
        { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
        unread && styles.conversationCardUnread,
        unread && { backgroundColor: appTheme.isDark ? '#17202C' : '#FFFDFE', borderColor: appTheme.isDark ? 'rgba(255,107,133,0.34)' : Colors.primaryBorder },
      ]}
    >
      {item.sellerAvatarUrl ? (
        <Image source={{ uri: item.sellerAvatarUrl }} style={styles.avatarImage} />
      ) : (
        <View style={[styles.avatar, { backgroundColor: item.sellerAvatarColor || hashTone(item.sellerName) }]}>
          <Text style={styles.avatarText}>{item.sellerAvatarInitial}</Text>
        </View>
      )}

      <View style={styles.conversationBody}>
        <View style={styles.rowBetween}>
          <View style={styles.nameRow}>
            <Text style={[styles.conversationName, { color: appTheme.colors.text }, unread && styles.conversationNameUnread]} numberOfLines={1}>
              {item.sellerName}
            </Text>
            {item.pinned ? <AppGlyph label="•" size={18} color={Colors.primary} /> : null}
          </View>
          <Text style={[styles.metaText, { color: appTheme.colors.muted }, unread && styles.metaTextUnread]}>{formatTime(item.lastMessageTime)}</Text>
        </View>

        <View style={styles.rowBetween}>
          {item.isTyping ? (
            <TypingDots />
          ) : (
            <Text style={[styles.previewText, { color: appTheme.colors.muted }, unread && styles.previewTextUnread, unread && { color: appTheme.colors.text }]} numberOfLines={1}>
              {unread ? formatUnreadPreview(item.unreadCount) : item.lastMessage}
            </Text>
          )}
          <Badge count={item.unreadCount} />
        </View>
      </View>
    </Pressable>
  );
});

const OrderCard = memo(({
  item,
  onPress,
}: {
  item: OrderUpdate;
  onPress: (item: OrderUpdate) => void;
}) => {
  const appTheme = useAppTheme();
  const statusColor = getOrderColor(item.status);

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[
        styles.orderCard,
        { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
        item.unread && styles.orderCardUnread,
        item.unread && { borderColor: appTheme.isDark ? 'rgba(255,107,133,0.34)' : Colors.primaryBorder },
      ]}
    >
      <View style={[styles.orderIcon, { backgroundColor: `${statusColor}18` }]}>
        <InboxIcon source={ORDER_ICON} size={18} />
      </View>

      <View style={styles.orderBody}>
        <View style={styles.rowBetween}>
          <View style={[styles.statusPill, { backgroundColor: `${statusColor}18` }]}>
            <Text style={[styles.statusPillText, { color: statusColor }]}>{item.statusLabel}</Text>
          </View>
          <Text style={[styles.metaText, { color: appTheme.colors.muted }]}>{formatTime(item.timestamp)}</Text>
        </View>

        <Text style={[styles.orderTitle, { color: appTheme.colors.text }]} numberOfLines={1}>{item.productName}</Text>
        <Text style={[styles.orderSubtitle, { color: appTheme.colors.muted }]} numberOfLines={2}>{item.statusDetail}</Text>

        <View style={styles.rowBetween}>
          <Text style={[styles.orderMeta, { color: appTheme.colors.muted }]}>{item.orderNumber}</Text>
          <Text style={[styles.orderAmount, { color: appTheme.colors.text }]}>{formatAmount(item.amount)}</Text>
        </View>

        {item.estimatedDelivery ? (
          <View style={styles.deliveryRow}>
            <AppGlyph label="•" size={16} color={appTheme.colors.muted} />
            <Text style={[styles.deliveryText, { color: appTheme.colors.muted }]}>Expected by {item.estimatedDelivery}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});

const AlertCard = memo(({
  item,
  onPress,
  onDismiss,
}: {
  item: Alert;
  onPress: (item: Alert) => void;
  onDismiss: (id: string) => void;
}) => {
  const appTheme = useAppTheme();
  const appearance = getAlertAppearance(item.type, appTheme.isDark);
  const iconSource = item.type === 'order_shipped' || item.type === 'order_delivered' ? ORDER_ICON : BELL_ICON;

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[
        styles.alertCard,
        { backgroundColor: appTheme.colors.surface, borderColor: appTheme.colors.border },
        !item.read && styles.alertCardUnread,
        !item.read && { borderColor: appTheme.isDark ? 'rgba(255,107,133,0.34)' : Colors.primaryBorder },
      ]}
    >
      <View style={[styles.alertIcon, { backgroundColor: appearance.bg }]}>
        {appearance.accent === '2' || appearance.accent === 'OK' || appearance.accent === 'Rs' ? (
          <AppGlyph label={appearance.accent} size={appearance.accent === 'OK' ? 12 : 15} color={appearance.color} />
        ) : (
          <InboxIcon source={iconSource} size={18} />
        )}
      </View>

      <View style={styles.alertBody}>
        <Text style={[styles.alertTitle, { color: appTheme.colors.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.alertSubtitle, { color: appTheme.colors.text }]} numberOfLines={1}>{item.subtitle}</Text>
        <Text style={[styles.alertBodyText, { color: appTheme.colors.muted }]} numberOfLines={1}>{item.body}</Text>
        <Text style={[styles.metaText, { color: appTheme.colors.muted }]}>{formatTime(item.timestamp)}</Text>
      </View>

      <TouchableOpacity onPress={() => onDismiss(item.id)} hitSlop={8} style={styles.alertDismiss}>
        <AppGlyph label="OK" size={11} color={appTheme.colors.muted} />
      </TouchableOpacity>
    </Pressable>
  );
});

const EmptyState = memo(({
  source,
  title,
  subtitle,
}: {
  source: ImageSourcePropType;
  title: string;
  subtitle: string;
}) => {
  const appTheme = useAppTheme();
  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconWrap, { backgroundColor: appTheme.colors.primarySoft, borderColor: appTheme.isDark ? 'rgba(255,107,133,0.34)' : Colors.primaryBorder }]}>
        <InboxIcon source={source} size={28} />
      </View>
      <Text style={[styles.emptyTitle, { color: appTheme.colors.text }]}>{title}</Text>
      <Text style={[styles.emptySubtitle, { color: appTheme.colors.muted }]}>{subtitle}</Text>
    </View>
  );
});

export default function InboxScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const appTheme = useAppTheme();
  const headerBg = appTheme.isDark ? appTheme.colors.surface : Colors.primary;
  const {
    filteredConversations,
    orderUpdates,
    alerts,
    activeTab,
    searchQuery,
    isConnected,
    isLoading,
    error,
    unreadMessages,
    unreadOrders,
    unreadAlerts,
    totalUnread,
    setActiveTab,
    setSearchQuery,
    markConversationRead,
    markOrderRead,
    dismissAlert,
    clearAllAlerts,
    refreshInbox,
  } = useInbox();

  const handleConversationPress = useCallback(
    async (conversation: Conversation) => {
      await markConversationRead(conversation.id);
      router.push({
        pathname: '/inbox/chat/[conversationId]',
        params: {
          conversationId: conversation.id,
          sellerId: conversation.sellerId,
          sellerName: conversation.sellerName,
          sellerColor: conversation.sellerAvatarColor,
          sellerAvatarUrl: conversation.sellerAvatarUrl || undefined,
        },
      });
    },
    [markConversationRead, router]
  );

  const handleOrderPress = useCallback(
    async (order: OrderUpdate) => {
      await markOrderRead(order.orderId);
      const productId = order.routeParams?.productId;
      const sellerId = order.routeParams?.sellerId ?? order.sellerId;

      if (productId) {
        router.push({ pathname: '/product/[productId]', params: { productId } });
        return;
      }

      if (sellerId) {
        router.push({ pathname: '/seller/[sellerId]', params: { sellerId } });
      }
    },
    [markOrderRead, router]
  );

  const handleAlertPress = useCallback(
    async (alert: Alert) => {
      await dismissAlert(alert.id);

      if (alert.routeTo?.startsWith('/')) {
        router.push({
          pathname: alert.routeTo as never,
          params: (alert.routeParams ?? {}) as never,
        });
        return;
      }

      const params = alert.routeParams ?? {};
      const productId = typeof params.productId === 'string' ? params.productId : undefined;
      const sellerId = typeof params.sellerId === 'string' ? params.sellerId : undefined;
      const sessionId = typeof params.sessionId === 'string' ? params.sessionId : undefined;

      if (productId) router.push({ pathname: '/product/[productId]', params: { productId } });
      else if (sellerId) router.push({ pathname: '/seller/[sellerId]', params: { sellerId } });
      else if (sessionId) router.push({ pathname: '/livestream/[sessionId]', params: { sessionId } });
    },
    [dismissAlert, router]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: appTheme.colors.background }]} edges={['top']}>
      <StatusBar barStyle={appTheme.isDark ? 'light-content' : 'light-content'} backgroundColor={headerBg} />

      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: headerBg, borderBottomColor: appTheme.isDark ? appTheme.colors.border : 'transparent' }]}>
        <View style={styles.brandRow}>
          <Text style={styles.logo}>Inbox</Text>

          <View style={styles.headerActions}>
            <View style={[styles.connectionPill, isConnected ? styles.connectionPillOn : styles.connectionPillOff]}>
              <View style={[styles.connectionDot, { backgroundColor: isConnected ? GREEN : Colors.error }]} />
              <Text style={styles.connectionText}>
                {isConnected ? 'Synced' : 'Retrying'}
              </Text>
            </View>

            <View style={styles.notificationButton}>
              <InboxIcon source={BELL_ICON} size={20} />
              {totalUnread > 0 ? (
                <View style={styles.headerNotificationBadge}>
                  <Text style={styles.headerNotificationBadgeText}>{totalUnread > 99 ? '99+' : totalUnread}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={[styles.tabBar, { backgroundColor: appTheme.isDark ? appTheme.colors.input : 'rgba(255,255,255,0.18)' }]}>
          <TabButton tab="messages" label="Messages" icon={CHAT_ICON} active={activeTab === 'messages'} unread={unreadMessages} onPress={setActiveTab} />
          <TabButton tab="orders" label="Orders" icon={ORDER_ICON} active={activeTab === 'orders'} unread={unreadOrders} onPress={setActiveTab} />
          <TabButton tab="alerts" label="Alerts" icon={BELL_ICON} active={activeTab === 'alerts'} unread={unreadAlerts} onPress={setActiveTab} />
        </View>

        {activeTab === 'messages' ? (
          <View style={[styles.searchWrap, { backgroundColor: appTheme.isDark ? appTheme.colors.input : Colors.white, borderColor: appTheme.isDark ? appTheme.colors.border : 'rgba(255,255,255,0.32)' }]}>
            <AppGlyph label="?" size={14} color={appTheme.colors.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search sellers or messages"
              placeholderTextColor={appTheme.colors.subtle}
              style={[styles.searchInput, { color: appTheme.colors.text }]}
              autoCapitalize="none"
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <AppGlyph label="x" size={14} color={appTheme.colors.muted} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: appTheme.isDark ? 'rgba(248,113,113,0.12)' : Colors.errorBg, borderColor: appTheme.isDark ? 'rgba(248,113,113,0.28)' : Colors.errorBorder }]}>
            <AppGlyph label="!" size={14} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.content, { backgroundColor: appTheme.colors.background }]}>
        {activeTab === 'messages' ? (
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <ConversationCard item={item} onPress={handleConversationPress} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <EmptyState
                source={CHAT_ICON}
                title="No conversations yet"
                subtitle="Start chatting with sellers during live sessions or product discovery."
              />
            }
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={refreshInbox} tintColor={Colors.primary} colors={[Colors.primary]} progressBackgroundColor={appTheme.colors.surface} />
            }
          />
        ) : null}

        {activeTab === 'orders' ? (
          <FlatList
            data={orderUpdates}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <OrderCard item={item} onPress={handleOrderPress} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <EmptyState
                source={ORDER_ICON}
                title="No order movement yet"
                subtitle="When purchases get confirmed, packed, or shipped, updates will land here."
              />
            }
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={refreshInbox} tintColor={Colors.primary} colors={[Colors.primary]} progressBackgroundColor={appTheme.colors.surface} />
            }
          />
        ) : null}

        {activeTab === 'alerts' ? (
          <FlatList
            data={alerts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <AlertCard item={item} onPress={handleAlertPress} onDismiss={dismissAlert} />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListHeaderComponent={
              alerts.length ? (
                <View style={styles.alertHeaderRow}>
                  <Text style={[styles.alertHeaderText, { color: appTheme.colors.muted }]}>{alerts.length} updates waiting</Text>
                  <TouchableOpacity onPress={clearAllAlerts}>
                    <Text style={styles.clearText}>Clear all</Text>
                  </TouchableOpacity>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <EmptyState
                source={BELL_ICON}
                title="You're all caught up"
                subtitle="Squad deals, live reminders, and order nudges will show up here."
              />
            }
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={refreshInbox} tintColor={Colors.primary} colors={[Colors.primary]} progressBackgroundColor={appTheme.colors.surface} />
            }
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    backgroundColor: Colors.primary,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  logo: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
  },
  headerNotificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  headerNotificationBadgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  connectionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  connectionPillOn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  connectionPillOff: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  connectionDot: {
    width: 7,
    height: 7,
    borderRadius: 7,
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.white,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radius.full,
    padding: 4,
    marginTop: Spacing[2],
  },
  tabButton: {
    flex: 1,
    borderRadius: Radius.full,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: Colors.white,
    ...Shadow.sm,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  tabButtonTextActive: {
    color: Colors.primary,
  },
  tabMiniBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabMiniBadgeActive: {
    backgroundColor: Colors.primaryBg,
  },
  tabMiniBadgeText: {
    fontSize: 10,
    color: Colors.white,
    fontWeight: '800',
  },
  tabMiniBadgeTextActive: {
    color: Colors.primary,
  },
  searchWrap: {
    marginTop: Spacing[3],
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  errorBanner: {
    marginTop: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorBg,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    color: Colors.error,
    fontSize: 13,
  },
  content: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  listContent: {
    padding: Spacing[4],
    paddingBottom: 120,
    flexGrow: 1,
  },
  conversationCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray200,
    ...Shadow.sm,
  },
  conversationCardUnread: {
    borderColor: Colors.primaryBorder,
    backgroundColor: '#FFFDFE',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  avatarText: {
    color: Colors.white,
    fontWeight: '800',
    fontSize: 22,
  },
  conversationBody: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  conversationName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  conversationNameUnread: {
    color: Colors.primaryDark,
  },
  previewText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  previewTextUnread: {
    color: Colors.ink,
    fontWeight: '600',
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  metaTextUnread: {
    color: Colors.primary,
    fontWeight: '700',
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  typingWrap: {
    flexDirection: 'row',
    gap: 4,
    paddingVertical: 4,
    alignItems: 'center',
    flex: 1,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  orderCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.gray200,
    flexDirection: 'row',
    gap: 12,
    ...Shadow.sm,
  },
  orderCardUnread: {
    borderColor: Colors.primaryBorder,
  },
  orderIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderBody: {
    flex: 1,
    gap: 8,
  },
  statusPill: {
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  orderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  orderSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  orderMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  orderAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deliveryText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertHeaderText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '800',
  },
  alertCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.gray200,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    ...Shadow.sm,
  },
  alertCardUnread: {
    borderColor: Colors.primaryBorder,
  },
  alertIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBody: {
    flex: 1,
    gap: 4,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  alertSubtitle: {
    fontSize: 13,
    color: Colors.textPrimary,
  },
  alertBodyText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  alertDismiss: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
});
