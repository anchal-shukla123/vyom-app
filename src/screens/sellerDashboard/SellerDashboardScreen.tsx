import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
  useColorScheme,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { FontSize, Radius, Spacing } from '@/constants';
import {
  BarChart,
  DonutChart,
  EmptyState,
  FadeInView,
  formatCompact,
  formatCurrency,
  getSellerTheme,
  LineChart,
  MetricCard,
  SectionHeader,
  SegmentedControl,
  SellerBottomNav,
  SellerIcon,
  SellerIconName,
  SellerNavKey,
  SellerTheme,
  SkeletonDashboard,
  StatusPill,
  timeAgo,
} from '@/components/sellerDashboard/SellerDashboardUI';
import { sellerDashboardService } from '@/services/sellerDashboardService';
import { useSellerDashboardStore, useSellerNotificationCount } from '@/store/sellerDashboardStore';
import { useThemeStore } from '@/store/themeStore';
import {
  BuyerChatThread,
  OrderStatus,
  ProductUpsertPayload,
  RefundStatus,
  SellerBanner,
  SellerCoupon,
  SellerDashboardPayload,
  SellerNotification,
  SellerOrder,
  SellerProduct,
  SellerRefund,
  SellerReview,
  SellerThemeMode,
  TopProduct,
  WalletTransaction,
} from '@/types/sellerDashboard.types';

type AnalyticsRange = 'daily' | 'weekly' | 'monthly' | 'yearly';
type ModalKind =
  | { type: 'order'; order: SellerOrder }
  | { type: 'product'; product?: SellerProduct }
  | { type: 'refund'; refund: SellerRefund }
  | { type: 'review'; review: SellerReview }
  | { type: 'notifications' }
  | { type: 'wallet' }
  | { type: 'settings' }
  | null;

const orderFilters: Array<{ key: OrderStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'returned', label: 'Returned' },
];

const refundFilters: Array<{ key: RefundStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'completed', label: 'Completed' },
];

const analyticsRanges: Array<{ key: AnalyticsRange; label: string }> = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];

export default function SellerDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const systemScheme = useColorScheme();
  const {
    dashboard,
    isLoading,
    isRefreshing,
    error,
    loadDashboard,
    refreshDashboard,
    stopRealtime,
  } = useSellerDashboardStore();
  const appThemeMode = useThemeStore((state) => state.mode);
  const unread = useSellerNotificationCount();
  const theme = useMemo(() => getSellerTheme(appThemeMode, systemScheme), [appThemeMode, systemScheme]);
  const [activeTab, setActiveTab] = useState<SellerNavKey>('home');
  const [modal, setModal] = useState<ModalKind>(null);

  useEffect(() => {
    loadDashboard();
    return () => stopRealtime();
  }, [loadDashboard, stopRealtime]);

  const openNotifications = () => setModal({ type: 'notifications' });

  const renderContent = () => {
    if (isLoading && !dashboard) return <SkeletonDashboard theme={theme} />;
    if (!dashboard) {
      return (
        <View style={styles.emptyShell}>
          <EmptyState
            title="Seller workspace unavailable"
            subtitle={error ?? 'Pull to refresh or check your API configuration.'}
            icon="analytics"
            theme={theme}
          />
        </View>
      );
    }

    if (activeTab === 'home') return <HomeTab dashboard={dashboard} theme={theme} onOpenModal={setModal} />;
    if (activeTab === 'orders') return <OrdersTab dashboard={dashboard} theme={theme} onOpenOrder={(order) => setModal({ type: 'order', order })} />;
    if (activeTab === 'products') return <ProductsTab dashboard={dashboard} theme={theme} onOpenProduct={(product) => setModal({ type: 'product', product })} />;
    if (activeTab === 'analytics') return <AnalyticsTab dashboard={dashboard} theme={theme} />;
    return <MoreTab dashboard={dashboard} theme={theme} onOpenModal={setModal} />;
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity style={[styles.iconButton, { backgroundColor: theme.surface, borderColor: theme.hairline }]} onPress={() => router.back()} activeOpacity={0.78}>
          <Text style={[styles.backText, { color: theme.text }]}>{'<'}</Text>
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={[styles.eyebrow, { color: theme.muted }]}>Seller Hub</Text>
          <View style={styles.titleRow}>
            <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
              {dashboard?.session.storeName ?? 'Vyom Seller'}
            </Text>
            {dashboard?.session.isVerified ? (
              <View style={[styles.verified, { backgroundColor: theme.blueSoft }]}>
                <SellerIcon name="check" color={theme.blue} size={14} />
              </View>
            ) : null}
          </View>
        </View>
        <TouchableOpacity style={[styles.iconButton, { backgroundColor: theme.surface, borderColor: theme.hairline }]} onPress={openNotifications} activeOpacity={0.78}>
          <SellerIcon name="bell" color={theme.text} />
          {unread > 0 ? (
            <View style={[styles.headerBadge, { backgroundColor: theme.primary }]}>
              <Text style={styles.headerBadgeText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: 112 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshDashboard} tintColor={theme.primary} />}
      >
        {renderContent()}
      </ScrollView>

      {dashboard ? (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.primary, bottom: 92 + insets.bottom }]}
          onPress={() => setModal({ type: 'product' })}
          activeOpacity={0.84}
        >
          <SellerIcon name="plus" color="#FFFFFF" size={26} />
        </TouchableOpacity>
      ) : null}

      <SellerBottomNav active={activeTab} unread={unread} theme={theme} onChange={setActiveTab} />
      <SellerDashboardModal modal={modal} theme={theme} onClose={() => setModal(null)} />
    </SafeAreaView>
  );
}

function HomeTab({
  dashboard,
  theme,
  onOpenModal,
}: {
  dashboard: SellerDashboardPayload;
  theme: SellerTheme;
  onOpenModal: (modal: ModalKind) => void;
}) {
  const orderBreakdown = [
    { label: 'Pending', value: dashboard.orders.filter((order) => order.status === 'pending').length, color: theme.amber },
    { label: 'Shipped', value: dashboard.orders.filter((order) => order.status === 'shipped').length, color: theme.blue },
    { label: 'Delivered', value: dashboard.orders.filter((order) => order.status === 'delivered').length, color: theme.green },
    { label: 'Returned', value: dashboard.orders.filter((order) => order.status === 'returned').length, color: theme.danger },
  ];

  return (
    <View style={styles.content}>
      <FadeInView style={[styles.hero, { backgroundColor: theme.dark ? '#151B27' : '#151722', shadowColor: theme.shadow }]}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroKicker}>Today</Text>
            <Text style={styles.heroValue}>{formatCurrency(286000)}</Text>
            <Text style={styles.heroSub}>171 orders, 5.8% conversion</Text>
          </View>
          <View style={styles.heroChip}>
            <Text style={styles.heroChipText}>+18.4%</Text>
          </View>
        </View>
        <LineChart data={dashboard.weeklyAnalytics} theme={getSellerTheme('dark', 'dark')} height={126} />
      </FadeInView>

      <View style={styles.metricGrid}>
        {dashboard.metrics.map((metric, index) => (
          <MetricCard key={metric.id} metric={metric} theme={theme} index={index} />
        ))}
      </View>

      <Card theme={theme}>
        <SectionHeader title="Weekly Sales & Orders" action="Monthly" theme={theme} />
        <LineChart data={dashboard.weeklyAnalytics} theme={theme} />
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Order Mix" theme={theme} />
        <DonutChart values={orderBreakdown} theme={theme} />
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Top Selling Products" action="Manage" onAction={() => onOpenModal({ type: 'product' })} theme={theme} />
        {dashboard.topProducts.map((product) => <TopProductRow key={product.id} product={product} theme={theme} />)}
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Recent Activity" theme={theme} />
        {dashboard.recentActivity.map((activity, index) => (
          <View key={activity.id} style={styles.timelineRow}>
            <View style={[styles.timelineDot, { backgroundColor: index === 0 ? theme.primary : theme.hairline }]} />
            <View style={styles.timelineCopy}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{activity.title}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{activity.description}</Text>
            </View>
            <Text style={[styles.timeText, { color: theme.muted }]}>{timeAgo(activity.createdAt)}</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

function OrdersTab({
  dashboard,
  theme,
  onOpenOrder,
}: {
  dashboard: SellerDashboardPayload;
  theme: SellerTheme;
  onOpenOrder: (order: SellerOrder) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const filtered = dashboard.orders.filter((order) => {
    const matchesFilter = filter === 'all' || order.status === filter;
    const matchesQuery = [order.id, order.customerName, order.customerPhone].join(' ').toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  return (
    <View style={styles.content}>
      <SearchBox value={query} onChangeText={setQuery} placeholder="Search orders, buyers, phones" theme={theme} />
      <HorizontalFilters<OrderStatus | 'all'> values={orderFilters} active={filter} onChange={setFilter} theme={theme} />
      <Card theme={theme}>
        <SectionHeader title="Orders Management" action={`${filtered.length} orders`} theme={theme} />
        {filtered.length ? filtered.map((order) => (
          <TouchableOpacity key={order.id} style={[styles.orderCard, { borderColor: theme.hairline }]} onPress={() => onOpenOrder(order)} activeOpacity={0.78}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{order.id}</Text>
                <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{order.customerName} · {order.itemCount} item</Text>
              </View>
              <StatusPill label={order.status} tone={statusTone(order.status)} theme={theme} />
            </View>
            <View style={styles.orderFooter}>
              <Text style={[styles.priceText, { color: theme.text }]}>{formatCurrency(order.total)}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{order.deliveryEta}</Text>
            </View>
          </TouchableOpacity>
        )) : <EmptyState title="No orders found" subtitle="Try a different status or search keyword." icon="orders" theme={theme} />}
      </Card>
    </View>
  );
}

function ProductsTab({
  dashboard,
  theme,
  onOpenProduct,
}: {
  dashboard: SellerDashboardPayload;
  theme: SellerTheme;
  onOpenProduct: (product?: SellerProduct) => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = dashboard.products.filter((product) =>
    [product.name, product.sku, product.category].join(' ').toLowerCase().includes(query.toLowerCase())
  );
  const lowStockCount = dashboard.products.filter((product) => product.stock <= product.lowStockThreshold).length;
  const productViews = dashboard.products.reduce((sum, product) => sum + product.views, 0);

  return (
    <View style={styles.content}>
      <SearchBox value={query} onChangeText={setQuery} placeholder="Search products, SKU, category" theme={theme} />
      <View style={styles.quickStats}>
        <MiniStat label="Active" value={dashboard.products.filter((product) => product.status === 'active').length} theme={theme} />
        <MiniStat label="Low stock" value={lowStockCount} theme={theme} tone="warn" />
        <MiniStat label="Views" value={productViews.toLocaleString('en-IN')} theme={theme} tone="info" />
      </View>
      <Card theme={theme}>
        <SectionHeader title="Product Management" action="Add" onAction={() => onOpenProduct()} theme={theme} />
        {filtered.length ? filtered.map((product) => (
          <TouchableOpacity key={product.id} style={[styles.productRow, { borderColor: theme.hairline }]} onPress={() => onOpenProduct(product)} activeOpacity={0.78}>
            <ProductThumb uri={product.imageUrl} theme={theme} />
            <View style={styles.productCopy}>
              <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>{product.name}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{product.sku} · {product.category}</Text>
              <View style={styles.productMeta}>
                <StatusPill label={product.stock <= product.lowStockThreshold ? 'low stock' : product.status} tone={product.stock <= product.lowStockThreshold ? 'warn' : 'good'} theme={theme} />
                <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{product.views.toLocaleString('en-IN')} views</Text>
              </View>
            </View>
            <View style={styles.productSide}>
              <Text style={[styles.priceText, { color: theme.text }]}>{formatCurrency(product.price)}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{product.stock} left</Text>
            </View>
          </TouchableOpacity>
        )) : <EmptyState title="No products found" subtitle="Add your first product or adjust the search." icon="products" theme={theme} />}
      </Card>
    </View>
  );
}

function AnalyticsTab({ dashboard, theme }: { dashboard: SellerDashboardPayload; theme: SellerTheme }) {
  const [range, setRange] = useState<AnalyticsRange>('weekly');
  const data = range === 'yearly' ? dashboard.yearlyAnalytics : range === 'monthly' ? dashboard.monthlyAnalytics : dashboard.weeklyAnalytics;
  const mostViewed = [...dashboard.products].sort((a, b) => b.views - a.views).slice(0, 3);

  return (
    <View style={styles.content}>
      <SegmentedControl<AnalyticsRange> values={analyticsRanges} active={range} onChange={setRange} theme={theme} />
      <Card theme={theme}>
        <SectionHeader title="Sales Analytics" theme={theme} />
        <LineChart data={data} metric={range === 'daily' ? 'sales' : 'sales'} theme={theme} />
      </Card>
      <Card theme={theme}>
        <SectionHeader title="Orders Analytics" theme={theme} />
        <BarChart data={data} theme={theme} />
      </Card>
      <Card theme={theme}>
        <SectionHeader title="Customer Growth" action={`${data.at(-1)?.customers ?? 0} new`} theme={theme} />
        <LineChart data={data} metric="customers" theme={theme} height={150} />
      </Card>
      <Card theme={theme}>
        <SectionHeader title="Conversion Analytics" action={`${data.at(-1)?.conversion ?? 0}%`} theme={theme} />
        <LineChart data={data} metric="conversion" theme={theme} height={150} />
      </Card>
      <Card theme={theme}>
        <SectionHeader title="Refund & Cancellation Analytics" theme={theme} />
        <LineChart data={data} metric="refunds" theme={theme} height={140} />
        <BarChart data={data.map((point) => ({ ...point, orders: point.cancellations ?? 0 }))} theme={theme} height={130} />
      </Card>
      <Card theme={theme}>
        <SectionHeader title="Most Viewed Products" theme={theme} />
        {mostViewed.map((product) => (
          <View key={product.id} style={styles.analyticsRow}>
            <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>{product.name}</Text>
            <Text style={[styles.priceText, { color: theme.primary }]}>{product.views.toLocaleString('en-IN')}</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

function MoreTab({
  dashboard,
  theme,
  onOpenModal,
}: {
  dashboard: SellerDashboardPayload;
  theme: SellerTheme;
  onOpenModal: (modal: ModalKind) => void;
}) {
  const [refundFilter, setRefundFilter] = useState<RefundStatus | 'all'>('all');
  const refunds = dashboard.refunds.filter((refund) => refundFilter === 'all' || refund.status === refundFilter);

  return (
    <View style={styles.content}>
      <Card theme={theme}>
        <SectionHeader title="Seller Wallet" action="Withdraw" onAction={() => onOpenModal({ type: 'wallet' })} theme={theme} />
        <View style={styles.walletGrid}>
          <MiniStat label="Balance" value={formatCurrency(dashboard.wallet.balance)} theme={theme} />
          <MiniStat label="This month" value={formatCurrency(dashboard.wallet.earningsThisMonth)} theme={theme} tone="good" />
          <MiniStat label="Pending" value={formatCurrency(dashboard.wallet.pendingSettlements)} theme={theme} tone="warn" />
        </View>
        {dashboard.wallet.transactions.slice(0, 2).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} theme={theme} />)}
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Refund Management" theme={theme} />
        <HorizontalFilters<RefundStatus | 'all'> values={refundFilters} active={refundFilter} onChange={setRefundFilter} theme={theme} compact />
        {refunds.map((refund) => (
          <TouchableOpacity key={refund.id} style={[styles.refundRow, { borderColor: theme.hairline }]} onPress={() => onOpenModal({ type: 'refund', refund })} activeOpacity={0.78}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{refund.id} · {refund.customerName}</Text>
              <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{refund.reason}</Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={[styles.priceText, { color: theme.text }]}>{formatCurrency(refund.amount)}</Text>
              <StatusPill label={refund.status} tone={refundTone(refund.status)} theme={theme} />
            </View>
          </TouchableOpacity>
        ))}
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Customer Reviews" theme={theme} />
        {dashboard.reviews.map((review) => <ReviewRow key={review.id} review={review} theme={theme} onPress={() => onOpenModal({ type: 'review', review })} />)}
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Growth Tools" theme={theme} />
        <ToolRow icon="bell" title="Notification History" subtitle={`${dashboard.notifications.length} events`} onPress={() => onOpenModal({ type: 'notifications' })} theme={theme} />
        <ToolRow icon="settings" title="Profile & Settings" subtitle={`${dashboard.settings.language} · ${dashboard.settings.theme} theme`} onPress={() => onOpenModal({ type: 'settings' })} theme={theme} />
        {dashboard.coupons.map((coupon) => <CouponRow key={coupon.id} coupon={coupon} theme={theme} />)}
        {dashboard.banners.map((banner) => <BannerRow key={banner.id} banner={banner} theme={theme} />)}
      </Card>

      <Card theme={theme}>
        <SectionHeader title="Delivery & Buyer Chat" theme={theme} />
        {dashboard.orders.filter((order) => order.status === 'shipped').map((order) => (
          <ToolRow key={order.id} icon="truck" title={`Track ${order.id}`} subtitle={order.deliveryEta} theme={theme} />
        ))}
        {dashboard.chatThreads.map((thread) => <ChatRow key={thread.id} thread={thread} theme={theme} />)}
      </Card>
    </View>
  );
}

function SellerDashboardModal({
  modal,
  theme,
  onClose,
}: {
  modal: ModalKind;
  theme: SellerTheme;
  onClose: () => void;
}) {
  const dashboard = useSellerDashboardStore((state) => state.dashboard);
  const markAllNotificationsRead = useSellerDashboardStore((state) => state.markAllNotificationsRead);
  const markNotificationRead = useSellerDashboardStore((state) => state.markNotificationRead);
  if (!modal || !dashboard) return null;

  const titleMap = {
    order: 'Order Details',
    product: modal.type === 'product' && modal.product ? 'Edit Product' : 'Add Product',
    refund: 'Refund Details',
    review: 'Review Management',
    notifications: 'Notifications',
    wallet: 'Seller Wallet',
    settings: 'Profile & Settings',
  } as const;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <TouchableOpacity style={[styles.modalShade, { backgroundColor: theme.overlay }]} activeOpacity={1} onPress={onClose} />
        <View style={[styles.modalSheet, { backgroundColor: theme.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>{titleMap[modal.type]}</Text>
            <TouchableOpacity style={[styles.modalClose, { backgroundColor: theme.slateSoft }]} onPress={onClose}>
              <Text style={[styles.modalCloseText, { color: theme.text }]}>x</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
            {modal.type === 'order' ? <OrderDetail order={modal.order} theme={theme} onClose={onClose} /> : null}
            {modal.type === 'product' ? <ProductForm product={modal.product} theme={theme} onClose={onClose} /> : null}
            {modal.type === 'refund' ? <RefundDetail refund={modal.refund} theme={theme} /> : null}
            {modal.type === 'review' ? <ReviewDetail review={modal.review} theme={theme} onClose={onClose} /> : null}
            {modal.type === 'notifications' ? (
              <NotificationsHistory
                notifications={dashboard.notifications}
                theme={theme}
                onRead={markNotificationRead}
                onReadAll={markAllNotificationsRead}
              />
            ) : null}
            {modal.type === 'wallet' ? <WalletDetail dashboard={dashboard} theme={theme} onClose={onClose} /> : null}
            {modal.type === 'settings' ? <SettingsDetail dashboard={dashboard} theme={theme} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function OrderDetail({ order, theme, onClose }: { order: SellerOrder; theme: SellerTheme; onClose: () => void }) {
  const updateOrderStatus = useSellerDashboardStore((state) => state.updateOrderStatus);
  const [saving, setSaving] = useState(false);

  const update = async (status: OrderStatus) => {
    setSaving(true);
    try {
      await updateOrderStatus(order.id, status);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const invoice = async () => {
    try {
      const url = await sellerDashboardService.downloadInvoice(order.id);
      Alert.alert('Invoice ready', url);
    } catch (err: any) {
      Alert.alert('Invoice unavailable', err?.response?.data?.message ?? err?.message ?? 'Invoice generation is not configured yet.');
    }
  };

  return (
    <View style={styles.modalStack}>
      <View style={styles.rowBetween}>
        <View>
          <Text style={[styles.bigValue, { color: theme.text }]}>{order.id}</Text>
          <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{order.customerName} · {order.customerPhone}</Text>
        </View>
        <StatusPill label={order.status} tone={statusTone(order.status)} theme={theme} />
      </View>
      <InfoBlock icon="truck" title="Delivery" subtitle={`${order.address}\n${order.deliveryEta}`} theme={theme} />
      {order.items.map((item) => (
        <View key={item.productId} style={[styles.lineItem, { borderColor: theme.hairline }]}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>{item.name}</Text>
          <Text style={[styles.rowSubtitle, { color: theme.muted }]}>Qty {item.quantity} · {formatCurrency(item.price)}</Text>
        </View>
      ))}
      <Tracker steps={order.tracking} theme={theme} />
      <View style={styles.modalActions}>
        {(['confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((status) => (
          <SmallButton key={status} label={status} onPress={() => update(status)} theme={theme} disabled={saving} />
        ))}
      </View>
      <PrimaryButton label="Download Invoice" icon="download" loading={saving} onPress={invoice} theme={theme} />
    </View>
  );
}

function ProductForm({ product, theme, onClose }: { product?: SellerProduct; theme: SellerTheme; onClose: () => void }) {
  const upsertProduct = useSellerDashboardStore((state) => state.upsertProduct);
  const deleteProduct = useSellerDashboardStore((state) => state.deleteProduct);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProductUpsertPayload>({
    id: product?.id,
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    category: product?.category ?? '',
    price: product?.price ?? 0,
    mrp: product?.mrp ?? 0,
    stock: product?.stock ?? 0,
    lowStockThreshold: product?.lowStockThreshold ?? 10,
    imageUri: product?.imageUrl,
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) setForm((value) => ({ ...value, imageUri: result.assets[0]?.uri }));
  };

  const submit = async () => {
    if (!form.name || !form.sku || !form.category) {
      Alert.alert('Missing product details', 'Add product name, SKU, and category.');
      return;
    }
    setSaving(true);
    try {
      await upsertProduct(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!product) return;
    setSaving(true);
    try {
      await deleteProduct(product.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.modalStack}>
      <TouchableOpacity style={[styles.imagePicker, { backgroundColor: theme.slateSoft, borderColor: theme.hairline }]} onPress={pickImage} activeOpacity={0.78}>
        {form.imageUri ? <Image source={{ uri: form.imageUri }} style={styles.imagePreview} /> : <SellerIcon name="products" color={theme.muted} size={30} />}
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>Upload product image</Text>
      </TouchableOpacity>
      <Field label="Product Name" value={form.name} onChangeText={(name) => setForm((value) => ({ ...value, name }))} theme={theme} />
      <Field label="SKU" value={form.sku} onChangeText={(sku) => setForm((value) => ({ ...value, sku }))} theme={theme} />
      <Field label="Category" value={form.category} onChangeText={(category) => setForm((value) => ({ ...value, category }))} theme={theme} />
      <Field label="Selling Price" value={String(form.price || '')} keyboardType="number-pad" onChangeText={(price) => setForm((value) => ({ ...value, price: Number(price || 0) }))} theme={theme} />
      <Field label="MRP" value={String(form.mrp || '')} keyboardType="number-pad" onChangeText={(mrp) => setForm((value) => ({ ...value, mrp: Number(mrp || 0) }))} theme={theme} />
      <Field label="Stock" value={String(form.stock || '')} keyboardType="number-pad" onChangeText={(stock) => setForm((value) => ({ ...value, stock: Number(stock || 0) }))} theme={theme} />
      <Field label="Low Stock Alert" value={String(form.lowStockThreshold || '')} keyboardType="number-pad" onChangeText={(lowStockThreshold) => setForm((value) => ({ ...value, lowStockThreshold: Number(lowStockThreshold || 0) }))} theme={theme} />
      <PrimaryButton label={product ? 'Save Product' : 'Add Product'} icon="check" loading={saving} onPress={submit} theme={theme} />
      {product ? <DangerButton label="Delete Product" loading={saving} onPress={remove} theme={theme} /> : null}
    </View>
  );
}

function RefundDetail({ refund, theme }: { refund: SellerRefund; theme: SellerTheme }) {
  return (
    <View style={styles.modalStack}>
      <View style={styles.rowBetween}>
        <View>
          <Text style={[styles.bigValue, { color: theme.text }]}>{refund.id}</Text>
          <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{refund.orderId} · {refund.customerName}</Text>
        </View>
        <Text style={[styles.bigValue, { color: theme.text }]}>{formatCurrency(refund.amount)}</Text>
      </View>
      <InfoBlock icon="refund" title="Reason" subtitle={refund.reason} theme={theme} />
      <Tracker steps={refund.tracker} theme={theme} />
      <View style={styles.modalActions}>
        <SmallButton label="Approve" theme={theme} />
        <SmallButton label="Reject" theme={theme} />
        <SmallButton label="Escalate" theme={theme} />
      </View>
    </View>
  );
}

function ReviewDetail({ review, theme, onClose }: { review: SellerReview; theme: SellerTheme; onClose: () => void }) {
  const replyToReview = useSellerDashboardStore((state) => state.replyToReview);
  const reportReview = useSellerDashboardStore((state) => state.reportReview);
  const [reply, setReply] = useState(review.reply ?? '');
  const [saving, setSaving] = useState(false);

  const submitReply = async () => {
    setSaving(true);
    try {
      await replyToReview(review.id, reply);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const report = async () => {
    setSaving(true);
    try {
      await reportReview(review.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.modalStack}>
      <Text style={[styles.bigValue, { color: theme.text }]}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</Text>
      <InfoBlock icon="review" title={`${review.customerName} · ${review.productName}`} subtitle={review.text} theme={theme} />
      <Field label="Reply to Review" value={reply} onChangeText={setReply} multiline theme={theme} />
      <PrimaryButton label="Send Reply" icon="check" loading={saving} onPress={submitReply} theme={theme} />
      <DangerButton label={review.reported ? 'Review Reported' : 'Report Abusive Review'} loading={saving || review.reported} onPress={report} theme={theme} />
    </View>
  );
}

function NotificationsHistory({
  notifications,
  theme,
  onRead,
  onReadAll,
}: {
  notifications: SellerNotification[];
  theme: SellerTheme;
  onRead: (id: string) => void;
  onReadAll: () => void;
}) {
  return (
    <View style={styles.modalStack}>
      <PrimaryButton label="Mark All Read" icon="check" onPress={onReadAll} theme={theme} />
      {notifications.map((notification) => (
        <TouchableOpacity key={notification.id} style={[styles.notificationRow, { borderColor: theme.hairline }]} onPress={() => onRead(notification.id)} activeOpacity={0.78}>
          <View style={[styles.notificationDot, { backgroundColor: notification.read ? theme.hairline : theme.primary }]} />
          <View style={styles.flex}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>{notification.title}</Text>
            <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{notification.message}</Text>
          </View>
          <Text style={[styles.timeText, { color: theme.muted }]}>{timeAgo(notification.createdAt)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function WalletDetail({ dashboard, theme, onClose }: { dashboard: SellerDashboardPayload; theme: SellerTheme; onClose: () => void }) {
  const requestWithdrawal = useSellerDashboardStore((state) => state.requestWithdrawal);
  const [amount, setAmount] = useState('50000');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const value = Number(amount || 0);
    if (value <= 0 || value > dashboard.wallet.balance) {
      Alert.alert('Invalid amount', 'Enter an amount within your wallet balance.');
      return;
    }
    setSaving(true);
    try {
      await requestWithdrawal(value);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.modalStack}>
      <InfoBlock icon="wallet" title="Available Balance" subtitle={formatCurrency(dashboard.wallet.balance)} theme={theme} />
      <Field label="Withdraw Amount" value={amount} keyboardType="number-pad" onChangeText={setAmount} theme={theme} />
      <PrimaryButton label="Withdraw Money" icon="wallet" loading={saving} onPress={submit} theme={theme} />
      {dashboard.wallet.transactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} theme={theme} />)}
    </View>
  );
}

function SettingsDetail({ dashboard, theme }: { dashboard: SellerDashboardPayload; theme: SellerTheme }) {
  const appThemeMode = useThemeStore((state) => state.mode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);
  const [push, setPush] = useState(dashboard.settings.pushNotifications);
  const [stock, setStock] = useState(dashboard.settings.lowStockAlerts);

  return (
    <View style={styles.modalStack}>
      <InfoBlock icon="settings" title={dashboard.settings.storeName} subtitle={`${dashboard.session.role} · ${dashboard.session.permissions.length} permissions`} theme={theme} />
      <SegmentedControl
        values={[
          { key: 'system' as SellerThemeMode, label: 'System' },
          { key: 'light' as SellerThemeMode, label: 'Light' },
          { key: 'dark' as SellerThemeMode, label: 'Dark' },
        ]}
        active={appThemeMode}
        onChange={setThemeMode}
        theme={theme}
      />
      <SettingsSwitch label="Push Notifications" value={push} onValueChange={setPush} theme={theme} />
      <SettingsSwitch label="Low Stock Alerts" value={stock} onValueChange={setStock} theme={theme} />
      <InfoBlock icon="wallet" title="Bank Account" subtitle={dashboard.settings.bankAccountMasked} theme={theme} />
      <InfoBlock icon="settings" title="Tax Details" subtitle={dashboard.settings.gstNumber} theme={theme} />
      <InfoBlock icon="chat" title="Language" subtitle={dashboard.settings.language} theme={theme} />
    </View>
  );
}

function Card({ children, theme }: { children: React.ReactNode; theme: SellerTheme }) {
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.hairline, shadowColor: theme.shadow }]}>
      {children}
    </View>
  );
}

function TopProductRow({ product, theme }: { product: TopProduct; theme: SellerTheme }) {
  return (
    <View style={[styles.productRow, { borderColor: theme.hairline }]}>
      <ProductThumb uri={product.imageUrl} theme={theme} />
      <View style={styles.productCopy}>
        <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>{product.name}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{product.category} · {product.unitsSold} sold</Text>
      </View>
      <View style={styles.alignEnd}>
        <Text style={[styles.priceText, { color: theme.text }]}>{formatCompact(product.revenue)}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{product.conversionRate}% CVR</Text>
      </View>
    </View>
  );
}

function ProductThumb({ uri, theme }: { uri?: string | null; theme: SellerTheme }) {
  if (uri) return <Image source={{ uri }} style={styles.productImage} />;
  return (
    <View style={[styles.productImage, styles.productImageEmpty, { backgroundColor: theme.slateSoft }]}>
      <SellerIcon name="products" color={theme.muted} size={22} />
    </View>
  );
}

function SearchBox({
  value,
  onChangeText,
  placeholder,
  theme,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  theme: SellerTheme;
}) {
  return (
    <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
      <SellerIcon name="search" color={theme.muted} size={20} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        style={[styles.searchInput, { color: theme.text }]}
      />
    </View>
  );
}

function HorizontalFilters<T extends string>({
  values,
  active,
  onChange,
  theme,
  compact,
}: {
  values: Array<{ key: T; label: string }>;
  active: T;
  onChange: (key: T) => void;
  theme: SellerTheme;
  compact?: boolean;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterRow, compact && styles.filterRowCompact]}>
      {values.map((item) => {
        const selected = item.key === active;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.filterChip, { backgroundColor: selected ? theme.primary : theme.surface, borderColor: selected ? theme.primary : theme.hairline }]}
            onPress={() => onChange(item.key)}
            activeOpacity={0.78}
          >
            <Text style={[styles.filterText, { color: selected ? '#FFFFFF' : theme.muted }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function MiniStat({ label, value, theme, tone = 'default' }: { label: string; value: string | number; theme: SellerTheme; tone?: 'default' | 'good' | 'warn' | 'info' }) {
  const color = tone === 'good' ? theme.green : tone === 'warn' ? theme.amber : tone === 'info' ? theme.blue : theme.text;
  return (
    <View style={[styles.miniStat, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
      <Text style={[styles.miniValue, { color }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.miniLabel, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

function ReviewRow({ review, theme, onPress }: { review: SellerReview; theme: SellerTheme; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.reviewRow, { borderColor: theme.hairline }]} onPress={onPress} activeOpacity={0.78}>
      <View style={styles.flex}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{review.customerName} · {'★'.repeat(review.rating)}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]} numberOfLines={2}>{review.text}</Text>
      </View>
      <StatusPill label={review.replied ? 'replied' : 'new'} tone={review.replied ? 'good' : 'warn'} theme={theme} />
    </TouchableOpacity>
  );
}

function ToolRow({ icon, title, subtitle, onPress, theme }: { icon: SellerIconName; title: string; subtitle: string; onPress?: () => void; theme: SellerTheme }) {
  return (
    <TouchableOpacity style={[styles.toolRow, { borderColor: theme.hairline }]} onPress={onPress} activeOpacity={0.78}>
      <View style={[styles.toolIcon, { backgroundColor: theme.primarySoft }]}>
        <SellerIcon name={icon} color={theme.primary} size={20} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{subtitle}</Text>
      </View>
      <Text style={[styles.chevron, { color: theme.muted }]}>{'>'}</Text>
    </TouchableOpacity>
  );
}

function CouponRow({ coupon, theme }: { coupon: SellerCoupon; theme: SellerTheme }) {
  return <ToolRow icon="filter" title={`Coupon ${coupon.code}`} subtitle={`${coupon.discount} · ${coupon.redemptions} used · ${coupon.status}`} theme={theme} />;
}

function BannerRow({ banner, theme }: { banner: SellerBanner; theme: SellerTheme }) {
  return <ToolRow icon="analytics" title={banner.title} subtitle={`${banner.placement} · ${banner.status} · ${banner.impressions.toLocaleString('en-IN')} views`} theme={theme} />;
}

function ChatRow({ thread, theme }: { thread: BuyerChatThread; theme: SellerTheme }) {
  return <ToolRow icon="chat" title={thread.buyerName} subtitle={`${thread.lastMessage} · ${thread.unread} unread`} theme={theme} />;
}

function TransactionRow({ transaction, theme }: { transaction: WalletTransaction; theme: SellerTheme }) {
  return (
    <View style={[styles.transactionRow, { borderColor: theme.hairline }]}>
      <View>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{transaction.title}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{transaction.status} · {timeAgo(transaction.createdAt)}</Text>
      </View>
      <Text style={[styles.priceText, { color: transaction.type === 'credit' ? theme.green : theme.danger }]}>
        {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
      </Text>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  theme,
  keyboardType = 'default',
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  theme: SellerTheme;
  keyboardType?: 'default' | 'number-pad';
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholderTextColor={theme.muted}
        style={[styles.input, multiline && styles.inputTall, { color: theme.text, backgroundColor: theme.background, borderColor: theme.hairline }]}
      />
    </View>
  );
}

function InfoBlock({ icon, title, subtitle, theme }: { icon: SellerIconName; title: string; subtitle: string; theme: SellerTheme }) {
  return (
    <View style={[styles.infoBlock, { backgroundColor: theme.background, borderColor: theme.hairline }]}>
      <View style={[styles.toolIcon, { backgroundColor: theme.primarySoft }]}>
        <SellerIcon name={icon} color={theme.primary} size={20} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: theme.muted }]}>{subtitle}</Text>
      </View>
    </View>
  );
}

function Tracker({ steps, theme }: { steps: Array<{ label: string; completed: boolean; at?: string }>; theme: SellerTheme }) {
  return (
    <View style={styles.tracker}>
      {steps.map((step, index) => (
        <View key={`${step.label}-${index}`} style={styles.trackerRow}>
          <View style={[styles.trackerDot, { backgroundColor: step.completed ? theme.green : theme.hairline }]} />
          <Text style={[styles.rowTitle, { color: step.completed ? theme.text : theme.muted }]}>{step.label}</Text>
          {step.at ? <Text style={[styles.timeText, { color: theme.muted }]}>{timeAgo(step.at)}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function SettingsSwitch({ label, value, onValueChange, theme }: { label: string; value: boolean; onValueChange: (value: boolean) => void; theme: SellerTheme }) {
  return (
    <View style={[styles.switchRow, { borderColor: theme.hairline }]}>
      <Text style={[styles.rowTitle, { color: theme.text }]}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ false: theme.subtle, true: theme.primarySoft }} thumbColor={value ? theme.primary : theme.muted} />
    </View>
  );
}

function PrimaryButton({ label, icon, loading, onPress, theme }: { label: string; icon: SellerIconName; loading?: boolean; onPress: () => void; theme: SellerTheme }) {
  return (
    <TouchableOpacity style={[styles.primaryButton, { backgroundColor: theme.primary }, loading && styles.disabled]} onPress={onPress} disabled={loading} activeOpacity={0.82}>
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <><SellerIcon name={icon} color="#FFFFFF" size={18} /><Text style={styles.primaryButtonText}>{label}</Text></>}
    </TouchableOpacity>
  );
}

function SmallButton({ label, onPress, theme, disabled }: { label: string; onPress?: () => void; theme: SellerTheme; disabled?: boolean }) {
  return (
    <TouchableOpacity style={[styles.smallButton, { backgroundColor: theme.slateSoft }, disabled && styles.disabled]} onPress={onPress} disabled={disabled} activeOpacity={0.82}>
      <Text style={[styles.smallButtonText, { color: theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function DangerButton({ label, loading, onPress, theme }: { label: string; loading?: boolean; onPress: () => void; theme: SellerTheme }) {
  return (
    <TouchableOpacity style={[styles.primaryButton, { backgroundColor: theme.dangerSoft }, loading && styles.disabled]} onPress={onPress} disabled={loading} activeOpacity={0.82}>
      {loading ? <ActivityIndicator color={theme.danger} /> : <><SellerIcon name="trash" color={theme.danger} size={18} /><Text style={[styles.primaryButtonText, { color: theme.danger }]}>{label}</Text></>}
    </TouchableOpacity>
  );
}

function statusTone(status: OrderStatus) {
  if (status === 'delivered') return 'good';
  if (status === 'pending' || status === 'confirmed') return 'warn';
  if (status === 'cancelled' || status === 'returned') return 'danger';
  return 'info';
}

function refundTone(status: RefundStatus) {
  if (status === 'completed' || status === 'approved') return 'good';
  if (status === 'pending') return 'warn';
  if (status === 'rejected') return 'danger';
  return 'info';
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[2],
    paddingBottom: Spacing[3],
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 24, fontWeight: '800', marginTop: Platform.OS === 'ios' ? -2 : -4 },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  headerTitle: { flex: 1, fontSize: FontSize.xl, fontWeight: '900' },
  verified: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerBadge: { position: 'absolute', top: 3, right: 2, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  headerBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  scroll: { paddingBottom: 120 },
  content: { paddingHorizontal: Spacing[4], gap: Spacing[4] },
  emptyShell: { padding: Spacing[4] },
  hero: {
    borderRadius: 24,
    padding: Spacing[4],
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 4,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroKicker: { color: 'rgba(255,255,255,0.62)', fontSize: FontSize.xs, fontWeight: '900', textTransform: 'uppercase' },
  heroValue: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.74)', fontSize: FontSize.sm, fontWeight: '800' },
  heroChip: { borderRadius: Radius.full, backgroundColor: 'rgba(28,169,122,0.2)', paddingHorizontal: Spacing[3], paddingVertical: 7 },
  heroChipText: { color: '#86EFAC', fontSize: FontSize.xs, fontWeight: '900' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing[3] },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: Spacing[4],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing[3] },
  rowTitle: { fontSize: FontSize.sm, fontWeight: '900' },
  rowSubtitle: { fontSize: FontSize.xs, fontWeight: '700', lineHeight: 18 },
  timeText: { fontSize: 10, fontWeight: '800' },
  priceText: { fontSize: FontSize.sm, fontWeight: '900' },
  bigValue: { fontSize: FontSize.xl, fontWeight: '900' },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], paddingVertical: Spacing[2] },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineCopy: { flex: 1, minWidth: 0 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderBottomWidth: 1, paddingVertical: Spacing[3] },
  productImage: { width: 54, height: 54, borderRadius: Radius.md, backgroundColor: '#E5E7EB' },
  productImageEmpty: { alignItems: 'center', justifyContent: 'center' },
  productCopy: { flex: 1, minWidth: 0 },
  productMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[2] },
  productSide: { alignItems: 'flex-end' },
  alignEnd: { alignItems: 'flex-end', gap: Spacing[1] },
  searchBox: { minHeight: 52, borderRadius: Radius.lg, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing[2], paddingHorizontal: Spacing[3] },
  searchInput: { flex: 1, fontSize: FontSize.sm, fontWeight: '800', paddingVertical: 0 },
  filterRow: { gap: Spacing[2], paddingVertical: Spacing[1] },
  filterRowCompact: { paddingBottom: Spacing[3] },
  filterChip: { borderWidth: 1, borderRadius: Radius.full, paddingHorizontal: Spacing[4], paddingVertical: 9 },
  filterText: { fontSize: FontSize.xs, fontWeight: '900' },
  orderCard: { borderBottomWidth: 1, paddingVertical: Spacing[3], gap: Spacing[3] },
  orderFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickStats: { flexDirection: 'row', gap: Spacing[2] },
  miniStat: { flex: 1, borderWidth: 1, borderRadius: Radius.lg, padding: Spacing[3], minHeight: 74 },
  miniValue: { fontSize: FontSize.base, fontWeight: '900' },
  miniLabel: { fontSize: FontSize.xs, fontWeight: '800', marginTop: 3 },
  analyticsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[3], paddingVertical: Spacing[2] },
  walletGrid: { gap: Spacing[2], marginBottom: Spacing[3] },
  refundRow: { borderBottomWidth: 1, paddingVertical: Spacing[3], flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[3] },
  reviewRow: { borderBottomWidth: 1, paddingVertical: Spacing[3], flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  toolRow: { minHeight: 64, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing[3], paddingVertical: Spacing[2] },
  toolIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chevron: { fontSize: FontSize.lg, fontWeight: '600' },
  transactionRow: { borderTopWidth: 1, paddingVertical: Spacing[3], flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[3] },
  flex: { flex: 1, minWidth: 0 },
  fab: {
    position: 'absolute',
    right: Spacing[5],
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF4D6D',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalShade: { ...StyleSheet.absoluteFillObject },
  modalSheet: { maxHeight: '88%', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], paddingBottom: Spacing[3] },
  modalTitle: { fontSize: FontSize.lg, fontWeight: '900' },
  modalClose: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { fontSize: FontSize.base, fontWeight: '900' },
  modalBody: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[8] },
  modalStack: { gap: Spacing[3] },
  modalActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  field: { gap: Spacing[1] },
  fieldLabel: { fontSize: FontSize.xs, fontWeight: '900' },
  input: { minHeight: 48, borderRadius: Radius.md, borderWidth: 1, paddingHorizontal: Spacing[3], fontSize: FontSize.sm, fontWeight: '800' },
  inputTall: { minHeight: 92, textAlignVertical: 'top', paddingTop: Spacing[3] },
  imagePicker: { minHeight: 150, borderWidth: 1, borderStyle: 'dashed', borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', gap: Spacing[2], overflow: 'hidden' },
  imagePreview: { width: '100%', height: 130 },
  primaryButton: { minHeight: 50, borderRadius: Radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], paddingHorizontal: Spacing[4] },
  primaryButtonText: { color: '#FFFFFF', fontSize: FontSize.sm, fontWeight: '900' },
  smallButton: { minHeight: 40, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[3] },
  smallButtonText: { fontSize: FontSize.xs, fontWeight: '900', textTransform: 'capitalize' },
  disabled: { opacity: 0.62 },
  lineItem: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3] },
  infoBlock: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing[3], flexDirection: 'row', gap: Spacing[3], alignItems: 'center' },
  tracker: { gap: Spacing[2] },
  trackerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  trackerDot: { width: 12, height: 12, borderRadius: 6 },
  notificationRow: { borderBottomWidth: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], paddingVertical: Spacing[3] },
  notificationDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  switchRow: { minHeight: 58, borderWidth: 1, borderRadius: Radius.lg, paddingHorizontal: Spacing[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
