import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing, Shadow } from '@/constants';
import { SellerLive, SellerPost } from '@/types/seller.types';

interface PostsProps {
  loading: boolean;
  posts: SellerPost[];
  onPostPress?: (post: SellerPost, index: number) => void;
}

interface LivesProps {
  loading: boolean;
  lives: SellerLive[];
  onPressLive?: (live: SellerLive) => void;
}

export function SellerPostsList({ loading, posts, onPostPress }: PostsProps) {
  if (loading) return <LoadingState />;
  if (!posts.length) return <EmptyState text="No feed posts yet." />;

  return (
    <View style={styles.grid}>
      {posts.map((post, index) => (
        <Pressable key={post.id} style={styles.tile} onPress={onPostPress ? () => onPostPress(post, index) : undefined}>
          <View style={styles.media}>
            {post.media_url ? (
              <Image source={{ uri: post.media_url }} style={styles.image} />
            ) : (
              <Text style={styles.placeholder}>{post.type.toUpperCase()}</Text>
            )}
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{post.type}</Text>
            </View>
          </View>
          <View style={styles.overlay}>
            <Text style={styles.meta}>{post.likes_count} likes</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

export function SellerLivesList({ loading, lives, onPressLive }: LivesProps) {
  if (loading) return <LoadingState />;
  if (!lives.length) return <EmptyState text="No live streams yet." />;

  return (
    <View style={styles.list}>
      {lives.map((live) => (
        <Pressable
          key={live.id}
          style={styles.liveCard}
          onPress={onPressLive ? () => onPressLive(live) : undefined}
        >
          <View style={[styles.liveDot, live.is_live && styles.liveDotActive]} />
          <View style={styles.liveCopy}>
            <Text style={styles.title} numberOfLines={1}>{live.title}</Text>
            <Text style={styles.meta}>{live.is_live ? 'Live now' : 'Ended'} - {live.viewers} viewers</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function LoadingState() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.center}>
      <Text style={styles.empty}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
    padding: Spacing[4],
  },
  tile: {
    width: '31.5%',
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray100,
    ...Shadow.sm,
  },
  media: {
    aspectRatio: 1,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  placeholder: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  typeBadge: {
    position: 'absolute',
    left: Spacing[2],
    top: Spacing[2],
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0,0,0,0.48)',
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
  },
  typeText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  overlay: {
    position: 'absolute',
    right: Spacing[2],
    bottom: Spacing[2],
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  meta: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  list: {
    padding: Spacing[4],
    gap: Spacing[3],
  },
  liveCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray100,
    padding: Spacing[4],
  },
  liveDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.gray300,
  },
  liveDotActive: { backgroundColor: Colors.primary },
  liveCopy: { flex: 1, minWidth: 0 },
  center: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
  },
  empty: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
  },
});
