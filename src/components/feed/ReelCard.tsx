import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Pressable,
  Animated,
} from 'react-native';
import CachedImage from '@/components/CachedImage';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { FeedPost } from '@/types/feed.types';
import { formatCount } from '@/utils/formatUtils';
import { followSeller, toggleLike, toggleSave, unfollowSeller } from '@/services/feedService';
import { useUser } from '@/store/authStore';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const FULL_HEIGHT = SCREEN_HEIGHT - 168;
const CARD_HEIGHT = Math.min(SCREEN_WIDTH * 1.48, 590);

interface Props {
  post: FeedPost;
  compact?: boolean;
}

const isImageUrl = (url: string) => !/\.(mp4|mov|m4v|webm)(\?|$)/i.test(url);

export default function ReelCard({ post, compact = false }: Props) {
  const user = useUser();
  const [liked, setLiked] = useState(post.is_liked ?? false);
  const [saved, setSaved] = useState(post.is_saved ?? false);
  const [likesCount, setLikesCount] = useState(post.likes_count ?? 0);
  const [followed, setFollowed] = useState(post.seller?.is_followed ?? false);
  const [showHeart, setShowHeart] = useState(false);
  const heartAnim = useRef(new Animated.Value(0)).current;
  const lastTapRef = useRef(0);
  const height = compact ? CARD_HEIGHT : FULL_HEIGHT;
  const mediaUrl = post.media_urls?.[0];

  const runHeartBurst = useCallback(() => {
    heartAnim.stopAnimation();
    heartAnim.setValue(0);
    setShowHeart(true);
    Animated.timing(heartAnim, {
      toValue: 1,
      duration: 720,
      useNativeDriver: true,
    }).start(() => setShowHeart(false));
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
    } catch {
      setSaved(previous);
    }
  }, [post.id, saved]);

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

  const heartScale = heartAnim.interpolate({
    inputRange: [0, 0.28, 1],
    outputRange: [0.35, 1.1, 1.45],
  });
  const heartOpacity = heartAnim.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: [0, 1, 0.85, 0],
  });
  const floatUp = heartAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, -70],
  });

  return (
    <View style={[styles.container, { height }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={handleMediaPress}>
        {mediaUrl && isImageUrl(mediaUrl) ? (
          <CachedImage source={{ uri: mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={styles.videoSurface}>
            <Text style={styles.playMark}>PLAY</Text>
          </View>
        )}
        <View style={styles.overlay} />
      </Pressable>

      {showHeart && (
        <View pointerEvents="none" style={styles.heartLayer}>
          <Animated.Text
            style={[
              styles.bigHeart,
              {
                opacity: heartOpacity,
                transform: [{ translateY: floatUp }, { scale: heartScale }, { rotate: '7deg' }],
              },
            ]}
          >
            ♥
          </Animated.Text>
        </View>
      )}

      <View style={styles.bottomLeft}>
        <View style={styles.sellerRow}>
          {post.seller?.avatar_url ? (
            <CachedImage source={{ uri: post.seller.avatar_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarLetter}>{post.seller?.name?.[0]?.toUpperCase() ?? 'S'}</Text>
            </View>
          )}
          <View style={styles.sellerInfo}>
            <Text style={styles.sellerName}>{post.seller?.name ?? 'Seller'}</Text>
            <Text style={styles.distanceText}>Reel</Text>
          </View>
          {post.seller?.id !== user?.id && (
            <TouchableOpacity style={styles.followBtn} onPress={handleFollow}>
              <Text style={styles.followBtnText}>{followed ? 'Following' : 'Follow'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {post.caption && <Text style={styles.caption} numberOfLines={2}>{post.caption}</Text>}
        {post.product && (
          <TouchableOpacity style={styles.shopBtn}>
            <Text style={styles.shopBtnText}>Shop Now - Rs {post.product.price}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.rightActions}>
        <Pressable style={styles.actionItem} onPress={() => handleLike(false)}>
          <View style={styles.actionCircle}>
            <Text style={[styles.actionIcon, liked && styles.activeIcon]}>{liked ? '♥' : '♡'}</Text>
          </View>
          <Text style={styles.actionLabel}>{formatCount(likesCount)}</Text>
        </Pressable>

        <Pressable style={styles.actionItem}>
          <View style={styles.actionCircle}>
            <Text style={styles.actionIcon}>○</Text>
          </View>
          <Text style={styles.actionLabel}>{formatCount(post.comments_count)}</Text>
        </Pressable>

        <Pressable style={styles.actionItem}>
          <View style={styles.actionCircle}>
            <Text style={styles.actionIcon}>⌲</Text>
          </View>
        </Pressable>

        <Pressable style={styles.actionItem} onPress={handleSave}>
          <View style={styles.actionCircle}>
            <Text style={[styles.actionIcon, saved && styles.activeIcon]}>{saved ? '▰' : '▱'}</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: SCREEN_WIDTH, position: 'relative', backgroundColor: Colors.ink },
  videoSurface: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  playMark: { color: Colors.white, fontSize: FontSize.xl, fontWeight: '900' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.18)' },
  heartLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigHeart: {
    color: Colors.primary,
    fontSize: 98,
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  bottomLeft: { position: 'absolute', bottom: Spacing[6], left: Spacing[4], right: 86 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing[3] },
  avatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.white },
  avatarFallback: { backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '800' },
  sellerInfo: { flex: 1, marginLeft: Spacing[2] },
  sellerName: { color: Colors.white, fontWeight: '800', fontSize: FontSize.sm },
  distanceText: { color: Colors.gray300, fontSize: FontSize.xs, marginTop: 2 },
  followBtn: {
    borderWidth: 1.4,
    borderColor: Colors.white,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: 5,
  },
  followBtnText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '700' },
  caption: { color: Colors.white, fontSize: FontSize.sm, lineHeight: 20, marginBottom: Spacing[2] },
  shopBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    alignSelf: 'flex-start',
  },
  shopBtnText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '800' },
  rightActions: {
    position: 'absolute',
    right: Spacing[3],
    bottom: 82,
    alignItems: 'center',
    gap: Spacing[4],
  },
  actionItem: { alignItems: 'center', gap: 4 },
  actionCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: {
    color: Colors.white,
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 30,
  },
  activeIcon: { color: Colors.primary },
  actionLabel: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
