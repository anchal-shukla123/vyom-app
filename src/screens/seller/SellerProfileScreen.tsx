import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import SellerAvatar from '@/components/seller/SellerAvatar';
import PostCard from '@/components/feed/PostCard';
import SellerProductGrid from '@/components/seller/SellerProductGrid';
import { SellerLivesList, SellerPostsList } from '@/components/seller/SellerPostsList';
import SellerReviewsList from '@/components/seller/SellerReviewsList';
import SellerStatsRow from '@/components/seller/SellerStatsRow';
import { Colors, FontSize, Radius, Spacing, Shadow } from '@/constants';
import { useSellerProfile } from '@/hooks/useSellerProfile';
import { useStoryViewerStore } from '@/store/storyViewerStore';
import { useUser } from '@/store/authStore';
import inboxService from '@/services/api/inboxService';
import { FeedPost } from '@/types/feed.types';
import { SellerPost, SellerTabKey } from '@/types/seller.types';

const TABS: SellerTabKey[] = ['Posts', 'Products', 'Lives', 'Reviews'];

const normalizeUrl = (url: string) =>
  /^https?:\/\//i.test(url) ? url : `https://${url}`;

const sanitizeAddressText = (value: string | null | undefined) => {
  if (!value) return null;

  const cleaned = value
    .replace(/\b(latitude|longitude|lat|lng|lon)\b\s*[:=]?\s*-?\d+(?:\.\d+)?/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/,+/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();

  if (!cleaned) return null;
  if (/^-?\d{1,3}(?:\.\d+)?\s*,\s*-?\d{1,3}(?:\.\d+)?$/.test(cleaned)) return null;

  return cleaned;
};

const getProfileAddress = (address: string | null, city: string | null, state: string | null) =>
  sanitizeAddressText(address)
  || [city, state].filter(Boolean).join(', ')
  || null;

type ViewerCard = {
  id: string;
  kind: 'post' | 'product';
  title: string;
  subtitle?: string | null;
  mediaUrl?: string | null;
  likes?: number;
  views?: number;
  productId?: string;
};

export default function SellerProfileScreen() {
  const router = useRouter();
  const user = useUser();
  const params = useLocalSearchParams<{ sellerId?: string | string[] }>();
  const sellerId = Array.isArray(params.sellerId) ? params.sellerId[0] : params.sellerId;
  const {
    activeTab,
    error,
    lives,
    loading,
    loadProfile,
    loadTab,
    posts,
    products,
    profile,
    reviews,
    removePost,
    setFollowing,
    storyGroup,
    tabLoading,
    updatePhoto,
  } = useSellerProfile(sellerId);
  const setStoryViewerGroups = useStoryViewerStore((state) => state.setGroups);
  const [refreshing, setRefreshing] = useState(false);
  const [followSaving, setFollowSaving] = useState(false);
  const [messageSaving, setMessageSaving] = useState(false);
  const [viewerCards, setViewerCards] = useState<ViewerCard[]>([]);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [postViewerStartIndex, setPostViewerStartIndex] = useState(0);
  const [viewerMode, setViewerMode] = useState<'posts' | 'products'>('posts');

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadProfile();
    setRefreshing(false);
  }, [loadProfile]);

  const handleFollow = async () => {
    if (!profile || followSaving) return;
    setFollowSaving(true);
    try {
      await setFollowing(!profile.is_following);
    } catch (err: any) {
      Alert.alert('Follow failed', err?.message ?? 'Please try again.');
    } finally {
      setFollowSaving(false);
    }
  };

  const handleMessage = async () => {
    if (!profile || messageSaving) return;
    if (!profile.is_following) {
      Alert.alert('Follow first', 'Follow this seller to start a conversation.');
      return;
    }

    setMessageSaving(true);
    try {
      const conversation = await inboxService.startSellerConversation(profile.id);
      router.push({
        pathname: '/inbox/chat/[conversationId]',
        params: {
          conversationId: conversation.id,
          sellerId: profile.id,
          sellerName: profile.shop_name || profile.seller_name || conversation.sellerName,
          sellerColor: conversation.sellerAvatarColor,
          sellerAvatarUrl: profile.profile_photo_url || conversation.sellerAvatarUrl || undefined,
        },
      });
    } catch (err: any) {
      Alert.alert('Unable to open chat', err?.message ?? 'Please try again.');
    } finally {
      setMessageSaving(false);
    }
  };

  const canEditPhoto = Boolean(profile?.is_owner && user?.role === 'seller');
  const profileAddress = profile
    ? getProfileAddress(profile.address, profile.city, profile.state)
    : null;
  const profileSubtitle = profile
    ? [profile.category, profileAddress].filter(Boolean).join(' ') || 'Local seller'
    : 'Local seller';
  const hasActiveStories = Boolean(storyGroup?.stories.length);

  const openSellerStory = useCallback(() => {
    if (!storyGroup?.stories.length) return;
    setStoryViewerGroups([storyGroup]);
    router.push({
      pathname: '/story-viewer',
      params: { initialGroupIndex: '0' },
    });
  }, [router, setStoryViewerGroups, storyGroup]);

  const toFeedPost = useCallback((post: SellerPost): FeedPost => ({
    id: post.id,
    user_id: profile?.id ?? sellerId ?? '',
    type: post.type === 'reel' ? 'reel' : 'post',
    caption: post.caption,
    media_urls: post.media_urls?.length ? post.media_urls : (post.media_url ? [post.media_url] : []),
    hashtags: post.hashtags ?? [],
    product_id: post.product_id,
    allow_comments: true,
    share_to_feed: true,
    squad_deal: false,
    expires_at: null,
    created_at: post.created_at,
    likes_count: post.likes_count,
    comments_count: 0,
    shares_count: 0,
    is_liked: false,
    is_saved: post.is_saved ?? false,
    seller: {
      id: profile?.id ?? sellerId ?? '',
      name: profile?.shop_name || profile?.seller_name || 'Seller',
      avatar_url: profile?.profile_photo_url ?? null,
      distance_km: null,
      is_followed: profile?.is_following ?? false,
    },
    product: null,
  }), [profile, sellerId]);

  const openPostViewer = (index: number) => {
    setViewerMode('posts');
    setPostViewerStartIndex(index);
    setViewerVisible(true);
  };

  const openProductViewer = (index: number) => {
    const cards = products.map((product) => ({
      id: product.id,
      kind: 'product' as const,
      title: product.name,
      subtitle: `INR ${Number(product.price || 0).toLocaleString('en-IN')}`,
      mediaUrl: product.image_url,
      productId: product.id,
    }));
    setViewerMode('products');
    setViewerCards(cards.slice(index));
    setViewerVisible(true);
  };

  if (loading && !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.centerText}>Loading seller profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backText}>{'<'}</Text>
          </TouchableOpacity>
          <Text style={styles.topTitle}>Seller Profile</Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Seller profile not found.'}</Text>
          <Text style={styles.centerText}>Only seller accounts have public shop profiles.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>{profile.shop_name}</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} />}
      >
        <View style={styles.banner}>
          <View style={styles.headerRow}>
            <TouchableOpacity
              activeOpacity={hasActiveStories ? 0.82 : 1}
              disabled={!hasActiveStories}
              onPress={openSellerStory}
              style={[styles.avatarStoryWrap, hasActiveStories && styles.avatarStoryWrapActive]}
            >
              <SellerAvatar
                photoUrl={profile.profile_photo_url}
                shopName={profile.shop_name}
                canEdit={canEditPhoto}
                onUpload={updatePhoto}
              />
              {hasActiveStories ? (
                <View style={styles.storyBadge}>
                  <Text style={styles.storyBadgeText}>{storyGroup?.count ?? storyGroup?.stories.length}</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <View style={styles.profileCopy}>
              <Text style={styles.shopName} numberOfLines={2}>{profile.shop_name}</Text>
              <Text style={styles.category} numberOfLines={2}>{profileSubtitle}</Text>
              <View style={styles.badges}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Trust {profile.trust_score}%</Text>
                </View>
                {!profile.is_owner ? (
                  <TouchableOpacity
                    style={[styles.followButton, profile.is_following && styles.followingButton]}
                    activeOpacity={0.84}
                    onPress={handleFollow}
                    disabled={followSaving}
                  >
                    {followSaving ? (
                      <ActivityIndicator
                        size="small"
                        color={profile.is_following ? Colors.primary : Colors.white}
                      />
                    ) : (
                      <Text style={[styles.followText, profile.is_following && styles.followingText]}>
                        {profile.is_following ? 'Following' : '+ Follow'}
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : null}
                {!profile.is_owner && profile.is_following ? (
                  <TouchableOpacity
                    style={styles.messageButton}
                    activeOpacity={0.84}
                    onPress={handleMessage}
                    disabled={messageSaving}
                  >
                    {messageSaving ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <Text style={styles.messageText}>Message</Text>
                    )}
                  </TouchableOpacity>
                ) : null}
                {profile.is_verified_local ? (
                  <View style={[styles.badge, styles.verifiedBadge]}>
                    <Text style={[styles.badgeText, styles.verifiedText]}>Verified Local</Text>
                  </View>
                ) : null}
                {hasActiveStories ? (
                  <TouchableOpacity style={styles.storyButton} activeOpacity={0.82} onPress={openSellerStory}>
                    <Text style={styles.storyButtonText}>View story</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

            </View>
          </View>

          <View style={styles.infoPanel}>
            <InfoLine
              label="Website"
              value={profile.website_url}
              onPress={profile.website_url ? () => Linking.openURL(normalizeUrl(profile.website_url!)) : undefined}
            />
            <InfoLine label="Address" value={profileAddress} />
            <InfoLine
              label="Contact"
              value={profile.contact}
              onPress={profile.contact ? () => Linking.openURL(`tel:${profile.contact}`) : undefined}
            />
          </View>
        </View>

        <SellerStatsRow
          followers={profile.followers_count}
          products={profile.products_count}
          sales={profile.sales_count}
          rating={profile.avg_rating}
        />

        <View style={styles.tabs}>
          {TABS.map((tab) => (
            <TouchableOpacity key={tab} style={styles.tab} activeOpacity={0.78} onPress={() => loadTab(tab)}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
              {activeTab === tab ? <View style={styles.tabIndicator} /> : null}
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'Products' ? (
          <SellerProductGrid
            products={products}
            loading={tabLoading && !products.length}
            onProductPress={(_productId, index) => openProductViewer(index)}
          />
        ) : null}
        {activeTab === 'Lives' ? (
          <SellerLivesList
            lives={lives}
            loading={tabLoading}
            onPressLive={(live) => router.push({
              pathname: profile.is_owner ? '/livestream/host/[sessionId]' : '/livestream/[sessionId]',
              params: { sessionId: live.id },
            })}
          />
        ) : null}
        {activeTab === 'Reviews' ? <SellerReviewsList reviews={reviews} loading={tabLoading} /> : null}
        {activeTab === 'Posts' ? (
          <SellerPostsList posts={posts} loading={tabLoading} onPostPress={(_post, index) => openPostViewer(index)} />
        ) : null}
      </ScrollView>

      <Modal
        visible={viewerVisible}
        animationType="slide"
        onRequestClose={() => setViewerVisible(false)}
      >
        <SafeAreaView style={styles.viewerSafe} edges={['top', 'bottom']}>
          <View style={styles.viewerHeader}>
            <Text style={styles.viewerHeaderTitle}>Seller Feed</Text>
            <TouchableOpacity style={styles.viewerCloseButton} onPress={() => setViewerVisible(false)}>
              <Text style={styles.viewerCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            contentContainerStyle={viewerMode === 'posts' ? styles.postViewerScroll : styles.viewerScroll}
            showsVerticalScrollIndicator={false}
          >
            {viewerMode === 'posts' ? posts.slice(postViewerStartIndex).map((post) => (
              <PostCard key={post.id} post={toFeedPost(post)} onDeleted={removePost} />
            )) : viewerCards.map((card) => (
              <View key={`${card.kind}-${card.id}`} style={styles.feedCard}>
                <View style={styles.feedMediaWrap}>
                  {card.mediaUrl ? (
                    <Image source={{ uri: card.mediaUrl }} style={styles.feedMedia} />
                  ) : (
                    <View style={styles.feedPlaceholder}>
                      <Text style={styles.feedPlaceholderText}>Vyom</Text>
                    </View>
                  )}
                  <View style={styles.feedTypeBadge}>
                    <Text style={styles.feedTypeText}>{card.kind.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={styles.feedCopy}>
                  <Text style={styles.feedTitle}>{card.title}</Text>
                  {card.subtitle ? <Text style={styles.feedSubtitle}>{card.subtitle}</Text> : null}
                  {card.kind === 'post' ? (
                    <Text style={styles.feedMeta}>{card.likes ?? 0} likes · {card.views ?? 0} views</Text>
                  ) : null}
                  {card.productId ? (
                    <TouchableOpacity
                      style={styles.feedAction}
                      onPress={() => {
                        setViewerVisible(false);
                        router.push({ pathname: '/product/[productId]', params: { productId: card.productId! } });
                      }}
                    >
                      <Text style={styles.feedActionText}>Open Product</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ))}
            {(viewerMode === 'posts' ? !posts.slice(postViewerStartIndex).length : !viewerCards.length) ? (
              <View style={styles.viewerEmpty}>
                <Text style={styles.centerText}>Nothing to show.</Text>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function InfoLine({ label, value, onPress }: { label: string; value: string | null; onPress?: () => void }) {
  return (
    <TouchableOpacity
      style={styles.infoLine}
      activeOpacity={onPress ? 0.75 : 1}
      onPress={onPress}
      disabled={!onPress}
    >
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, onPress && styles.infoLink]} numberOfLines={3}>
        {value || 'Not added'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingBottom: 110 },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[3],
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
  },
  topTitle: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  banner: {
    margin: Spacing[4],
    borderRadius: Radius.xl,
    backgroundColor: Colors.white,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    ...Shadow.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarStoryWrap: {
    marginRight: Spacing[4],
    borderRadius: Radius.full,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
    position: 'relative',
  },
  avatarStoryWrapActive: {
    borderColor: Colors.primary,
  },
  storyBadge: {
    position: 'absolute',
    right: -2,
    bottom: 2,
    minWidth: 22,
    height: 22,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '900',
  },
  profileCopy: { flex: 1, minWidth: 0 },
  shopName: {
    color: Colors.textPrimary,
    fontSize: FontSize['2xl'],
    fontWeight: '900',
    lineHeight: 30,
  },
  category: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    fontWeight: '800',
    marginTop: 4,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[3],
  },
  badge: {
    borderRadius: Radius.full,
    backgroundColor: Colors.warningBg,
    borderWidth: 1,
    borderColor: '#F5D58B',
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
  },
  badgeText: {
    color: Colors.warning,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  verifiedBadge: {
    backgroundColor: Colors.blueBg,
    borderColor: '#A7D8FF',
  },
  verifiedText: { color: Colors.blue },
  storyButton: {
    minHeight: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: 6,
  },
  storyButtonText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  followButton: {
    minHeight: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: 6,
  },
  followingButton: {
    backgroundColor: Colors.white,
    borderWidth: 1.4,
    borderColor: Colors.primary,
  },
  followText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  followingText: { color: Colors.primary },
  messageButton: {
    minHeight: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: 6,
  },
  messageText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  infoPanel: {
    marginTop: Spacing[4],
    borderRadius: Radius.md,
    backgroundColor: '#FFFDFE',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  infoLine: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  infoLabel: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  infoValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '800',
    lineHeight: 22,
    marginTop: 4,
  },
  infoLink: { color: Colors.primary },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.gray100,
    marginTop: Spacing[4],
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabText: {
    color: Colors.textTertiary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  tabTextActive: { color: Colors.primary },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: Spacing[3],
    right: Spacing[3],
    height: 3,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
  },
  centerText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: Spacing[2],
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  viewerSafe: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  viewerHeader: {
    minHeight: 56,
    paddingHorizontal: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  viewerHeaderTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  viewerCloseButton: {
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
  },
  viewerCloseText: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  viewerScroll: {
    padding: Spacing[4],
    gap: Spacing[4],
    paddingBottom: Spacing[8],
  },
  postViewerScroll: {
    paddingBottom: Spacing[8],
    backgroundColor: Colors.gray50,
  },
  feedCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray100,
    ...Shadow.sm,
  },
  feedMediaWrap: {
    aspectRatio: 1,
    backgroundColor: Colors.ink,
    position: 'relative',
  },
  feedMedia: {
    width: '100%',
    height: '100%',
  },
  feedPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedPlaceholderText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  feedTypeBadge: {
    position: 'absolute',
    left: Spacing[2],
    top: Spacing[2],
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
  },
  feedTypeText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  feedCopy: {
    padding: Spacing[4],
    gap: 4,
  },
  feedTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  feedSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  feedMeta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    marginTop: 2,
  },
  feedAction: {
    marginTop: Spacing[2],
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
  },
  feedActionText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  viewerEmpty: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
