import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Animated,
  Modal,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { FeedPost } from '@/types/feed.types';
import { formatDistanceToNow } from '@/utils/dateUtils';
import { formatCount } from '@/utils/formatUtils';
import { deletePost, followSeller, toggleLike, toggleSave, unfollowSeller } from '@/services/feedService';
import { useUser } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import CachedImage from '@/components/CachedImage';
import TaggedProductStrip from '@/components/products/TaggedProductStrip';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MEDIA_HEIGHT = Math.min(SCREEN_WIDTH * 1.18, 520);

interface Props {
  post: FeedPost;
  onDeleted?: (postId: string) => void;
  onSavedChange?: (postId: string, saved: boolean) => void;
}

const isVideoUrl = (url: string) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(url);

const LONG_CAPTION_LENGTH = 130;
const COLLAPSED_HASHTAG_COUNT = 4;

export default function PostCard({ post, onDeleted, onSavedChange }: Props) {
  const router = useRouter();
  const user = useUser();
  const appTheme = useAppTheme();
  const [liked, setLiked] = useState(post.is_liked ?? false);
  const [saved, setSaved] = useState(post.is_saved ?? false);
  const [likesCount, setLikesCount] = useState(post.likes_count ?? 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [followed, setFollowed] = useState(post.seller?.is_followed ?? false);
  const [showHearts, setShowHearts] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const heartAnim = useRef(new Animated.Value(0)).current;
  const lastTapRef = useRef(0);

  const runHeartBurst = useCallback(() => {
    heartAnim.stopAnimation();
    heartAnim.setValue(0);
    setShowHearts(true);
    Animated.timing(heartAnim, {
      toValue: 1,
      duration: 760,
      useNativeDriver: true,
    }).start(() => setShowHearts(false));
  }, [heartAnim]);

  const commitLike = useCallback(async (next: boolean, previousLiked: boolean, previousCount: number) => {
    try {
      await toggleLike(post.id, next);
    } catch {
      setLiked(previousLiked);
      setLikesCount(previousCount);
    }
  }, [post.id]);

  const handleLike = useCallback((forceLike = false) => {
    const previousLiked = liked;
    const previousCount = likesCount;
    const next = forceLike ? true : !liked;

    if (next) runHeartBurst();
    if (next === liked) return;

    setLiked(next);
    setLikesCount((count) => Math.max(0, count + (next ? 1 : -1)));
    commitLike(next, previousLiked, previousCount);
  }, [commitLike, liked, likesCount, runHeartBurst]);

  const handleMediaPress = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      handleLike(true);
    }
    lastTapRef.current = now;
  }, [handleLike]);

  const handleSave = useCallback(async () => {
    const previous = saved;
    const next = !saved;
    setSaved(next);
    try {
      await toggleSave(post.id, next);
      onSavedChange?.(post.id, next);
    } catch {
      setSaved(previous);
    }
  }, [onSavedChange, post.id, saved]);

  const handleMenuSave = useCallback(async () => {
    setMenuVisible(false);
    await handleSave();
  }, [handleSave]);

  const handleShare = useCallback(async () => {
    setMenuVisible(false);
    const shareText = [
      post.caption?.trim() || `${post.seller?.name ?? 'A seller'} shared a post on Vyom`,
      (post.hashtags ?? []).map((tag) => tag.startsWith('#') ? tag : `#${tag}`).join(' '),
    ].filter(Boolean).join('\n');

    try {
      await Share.share({ message: shareText });
    } catch {
      Alert.alert('Share failed', 'Could not open sharing options right now.');
    }
  }, [post.caption, post.hashtags, post.seller?.name]);

  const handleDelete = useCallback(() => {
    setMenuVisible(false);
    Alert.alert(
      'Delete post?',
      'This will remove the post from your profile and feed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePost(post.id);
              onDeleted?.(post.id);
            } catch (err: any) {
              Alert.alert('Delete failed', err?.message ?? 'Please try again.');
            }
          },
        },
      ],
    );
  }, [onDeleted, post.id]);

  const handleFollow = useCallback(async () => {
    const previous = followed;
    const next = !followed;
    setFollowed(next);
    try {
      if (next) await followSeller(post.seller.id);
      else await unfollowSeller(post.seller.id);
    } catch {
      setFollowed(previous);
    }
  }, [followed, post.seller.id]);

  const openSellerProfile = useCallback(() => {
    if (!post.seller?.id) return;
    router.push({
      pathname: '/seller/[sellerId]',
      params: { sellerId: post.seller.id },
    });
  }, [post.seller?.id, router]);

  const openTaggedProduct = useCallback(() => {
    if (!post.product?.id) return;
    router.push({
      pathname: '/product/[productId]',
      params: { productId: post.product.id },
    });
  }, [post.product?.id, router]);

  const caption = post.caption?.trim();
  const hashtags = post.hashtags ?? [];
  const media = post.media_urls ?? [];
  const isMulti = media.length > 1;
  const isOwner = post.user_id === user?.id || post.seller?.id === user?.id;
  const hasLongCaption = Boolean(
    (caption && caption.length > LONG_CAPTION_LENGTH) || hashtags.length > COLLAPSED_HASHTAG_COUNT,
  );

  const updateActiveIndex = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const pageWidth = e.nativeEvent.layoutMeasurement.width || SCREEN_WIDTH;
    const nextIndex = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    setActiveIndex(Math.max(0, Math.min(nextIndex, media.length - 1)));
  }, [media.length]);

  const heartScale = heartAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.35, 1.12, 1.55],
  });
  const heartOpacity = heartAnim.interpolate({
    inputRange: [0, 0.25, 0.72, 1],
    outputRange: [0, 1, 0.85, 0],
  });
  const floatUp = heartAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, -72],
  });

  return (
    <View style={[styles.card, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
      <View style={styles.sellerRow}>
        <Pressable style={styles.sellerIdentity} onPress={openSellerProfile}>
          {post.seller?.avatar_url ? (
            <CachedImage source={{ uri: post.seller.avatar_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarLetter}>{post.seller?.name?.[0]?.toUpperCase() ?? 'S'}</Text>
            </View>
          )}

          <View style={styles.sellerInfo}>
            <Text style={[styles.sellerName, { color: appTheme.colors.text }]}>{post.seller?.name ?? 'Seller'}</Text>
            <Text style={[styles.metaText, { color: appTheme.colors.subtle }]}>{formatDistanceToNow(post.created_at)}</Text>
          </View>
        </Pressable>

        {post.seller?.id !== user?.id && (
          <TouchableOpacity
            style={[styles.followBtn, !followed && { backgroundColor: appTheme.colors.surface }, followed && styles.followingBtn]}
            onPress={handleFollow}
          >
            <Text style={[styles.followBtnText, followed && styles.followingBtnText]}>
              {followed ? 'Following' : 'Follow'}
            </Text>
          </TouchableOpacity>
        )}

        <Pressable style={styles.moreButton} hitSlop={8} onPress={() => setMenuVisible(true)}>
          <Text style={[styles.moreText, { color: appTheme.colors.text }]}>...</Text>
        </Pressable>
      </View>

      <View style={styles.mediaContainer}>
        <ScrollView
          horizontal
          pagingEnabled
          nestedScrollEnabled
          directionalLockEnabled
          disableIntervalMomentum
          snapToInterval={SCREEN_WIDTH}
          snapToAlignment="start"
          decelerationRate="fast"
          scrollEnabled={isMulti}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={updateActiveIndex}
          onScrollEndDrag={updateActiveIndex}
        >
          {media.map((item, index) => (
            <Pressable key={`${item}_${index}`} style={styles.mediaPage} onPress={handleMediaPress}>
              {isVideoUrl(item) ? (
                <View style={styles.videoPlaceholder}>
                  <Text style={styles.videoLabel}>REEL</Text>
                </View>
              ) : (
                <CachedImage source={{ uri: item }} style={styles.mediaImage} contentFit="cover" />
              )}
            </Pressable>
          ))}
        </ScrollView>

        {isMulti && (
          <View style={styles.indexBadge}>
            <Text style={styles.indexBadgeText}>{activeIndex + 1}/{media.length}</Text>
          </View>
        )}

        {showHearts && (
          <View pointerEvents="none" style={styles.heartLayer}>
            <Animated.Text
              style={[
                styles.bigHeart,
                {
                  opacity: heartOpacity,
                  transform: [{ translateY: floatUp }, { scale: heartScale }, { rotate: '-8deg' }],
                },
              ]}
            >
              ♥
            </Animated.Text>
            <Animated.Text
              style={[
                styles.smallHeart,
                styles.smallHeartLeft,
                { opacity: heartOpacity, transform: [{ translateY: floatUp }, { scale: heartScale }] },
              ]}
            >
              ♥
            </Animated.Text>
            <Animated.Text
              style={[
                styles.smallHeart,
                styles.smallHeartRight,
                { opacity: heartOpacity, transform: [{ translateY: floatUp }, { scale: heartScale }] },
              ]}
            >
              ♥
            </Animated.Text>
          </View>
        )}
      </View>

      {post.product ? (
        <TaggedProductStrip product={post.product} onPress={openTaggedProduct} />
      ) : null}

      <View style={styles.actionRow}>
        <View style={styles.leftActions}>
          <Pressable style={styles.iconBtn} onPress={() => handleLike(false)}>
            <Text style={[styles.iconText, { color: appTheme.colors.text }, liked && styles.likedIcon]}>{liked ? '♥' : '♡'}</Text>
          </Pressable>
          <Pressable style={styles.iconBtn}>
            <Text style={[styles.iconText, { color: appTheme.colors.text }]}>○</Text>
          </Pressable>
          <Pressable style={styles.iconBtn}>
            <Text style={[styles.iconText, { color: appTheme.colors.text }]}>⌲</Text>
          </Pressable>
        </View>

        {isMulti && (
          <View style={styles.dotsRow}>
            {media.map((item, index) => (
              <View
                key={`${item}_${index}_dot`}
                style={[styles.dot, index === activeIndex && styles.dotActive]}
              />
            ))}
          </View>
        )}

        <Pressable style={styles.iconBtn} onPress={handleSave}>
          <Text style={[styles.iconText, { color: appTheme.colors.text }, saved && styles.likedIcon]}>{saved ? '▰' : '▱'}</Text>
        </Pressable>
      </View>

      <View style={styles.textBlock}>
        <Text style={[styles.likesText, { color: appTheme.colors.text }]}>{formatCount(likesCount)} likes</Text>
        {(caption || hashtags.length > 0) && (
          <>
            <Text style={[styles.caption, { color: appTheme.colors.text }]} numberOfLines={captionExpanded ? undefined : 3}>
              <Text style={[styles.captionSeller, { color: appTheme.colors.text }]}>{post.seller?.name ?? 'Seller'} </Text>
              {caption}
              {hashtags.map((tag) => (
                <Text key={tag} style={styles.hashtag}> {tag.startsWith('#') ? tag : `#${tag}`}</Text>
              ))}
            </Text>
            {hasLongCaption ? (
              <Pressable
                style={styles.showMoreButton}
                hitSlop={6}
                onPress={() => setCaptionExpanded((expanded) => !expanded)}
              >
                <Text style={[styles.showMoreText, { color: appTheme.colors.subtle }]}>{captionExpanded ? 'Show less' : 'Show more'}</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuVisible(false)}>
          <Pressable style={[styles.menuSheet, { backgroundColor: appTheme.colors.surface }]}>
            <MenuOption label={saved ? 'Unsave post' : 'Save post'} onPress={handleMenuSave} />
            <MenuOption label="Share post" onPress={handleShare} />
            {isOwner ? <MenuOption label="Delete post" destructive onPress={handleDelete} /> : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function MenuOption({
  destructive,
  label,
  onPress,
}: {
  destructive?: boolean;
  label: string;
  onPress: () => void;
}) {
  const appTheme = useAppTheme();
  return (
    <Pressable style={[styles.menuOption, { borderBottomColor: appTheme.colors.border }]} onPress={onPress}>
      <Text style={[styles.menuOptionText, { color: appTheme.colors.text }, destructive && styles.menuOptionDanger]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    marginBottom: Spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray100,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
  },
  sellerIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: { width: 38, height: 38, borderRadius: 19, marginRight: Spacing[3] },
  avatarFallback: { backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { color: Colors.white, fontWeight: '800', fontSize: FontSize.sm },
  sellerInfo: { flex: 1 },
  sellerName: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textPrimary },
  metaText: { fontSize: FontSize.xs, color: Colors.textTertiary, marginTop: 2 },
  followBtn: {
    borderWidth: 1.3,
    borderColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 5,
    marginRight: Spacing[2],
  },
  followingBtn: { backgroundColor: Colors.primary },
  followBtnText: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.primary },
  followingBtnText: { color: Colors.white },
  moreButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '800',
    lineHeight: 18,
    paddingBottom: 8,
  },
  mediaContainer: { position: 'relative', height: MEDIA_HEIGHT, backgroundColor: Colors.gray50 },
  mediaPage: { width: SCREEN_WIDTH, height: MEDIA_HEIGHT },
  mediaImage: { width: SCREEN_WIDTH, height: MEDIA_HEIGHT },
  videoPlaceholder: {
    width: SCREEN_WIDTH,
    height: MEDIA_HEIGHT,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  videoLabel: { color: Colors.white, fontSize: FontSize.xl, fontWeight: '900' },
  indexBadge: {
    position: 'absolute',
    top: Spacing[3],
    right: Spacing[3],
    backgroundColor: 'rgba(0,0,0,0.48)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 4,
  },
  indexBadgeText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '700' },
  heartLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigHeart: {
    color: Colors.primary,
    fontSize: 96,
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  smallHeart: {
    position: 'absolute',
    color: Colors.primary,
    fontSize: 34,
  },
  smallHeartLeft: { left: SCREEN_WIDTH / 2 - 84, top: MEDIA_HEIGHT / 2 + 6 },
  smallHeartRight: { right: SCREEN_WIDTH / 2 - 92, top: MEDIA_HEIGHT / 2 - 34 },
  actionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[3],
    paddingTop: Spacing[2],
  },
  leftActions: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconBtn: {
    width: 42,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 31,
  },
  likedIcon: { color: Colors.primary },
  dotsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.gray300 },
  dotActive: { backgroundColor: Colors.primary },
  textBlock: { paddingHorizontal: Spacing[4], paddingBottom: Spacing[4] },
  likesText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textPrimary, marginBottom: 5 },
  caption: { fontSize: FontSize.sm, color: Colors.textPrimary, lineHeight: 20 },
  captionSeller: { fontWeight: '800', color: Colors.textPrimary },
  hashtag: { color: Colors.primary, fontWeight: '700' },
  showMoreButton: { alignSelf: 'flex-start', marginTop: 4 },
  showMoreText: { color: Colors.textTertiary, fontSize: FontSize.sm, fontWeight: '800' },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    margin: Spacing[4],
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  menuOption: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray100,
  },
  menuOptionText: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '800',
  },
  menuOptionDanger: { color: Colors.error },
  shopBtn: {
    marginTop: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    alignSelf: 'flex-start',
  },
  shopBtnText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '800' },
});
