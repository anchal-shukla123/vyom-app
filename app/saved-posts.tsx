import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import CachedImage from '@/components/CachedImage';
import PostCard from '@/components/feed/PostCard';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { useFeed } from '@/hooks/useFeed';
import { fetchSavedPosts } from '@/services/feedService';
import { FeedPost } from '@/types/feed.types';

const GRID_COLUMNS = 3;
const GRID_GAP = 2;

const isVideoUrl = (url: string) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(url);

export default function SavedPostsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const {
    error,
    load,
    loadMore,
    loading,
    posts,
    refresh,
    refreshing,
    removePost,
  } = useFeed(fetchSavedPosts, 24);

  const closeSelectedPost = useCallback(() => setSelectedPost(null), []);

  const handleRemovePost = useCallback((postId: string) => {
    removePost(postId);
    setSelectedPost((current) => (current?.id === postId ? null : current));
  }, [removePost]);

  const tileSize = Math.floor((width - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS);

  const renderGridItem = useCallback(({ item, index }: { item: FeedPost; index: number }) => {
    const thumbnail = item.media_urls?.[0];
    const isLastColumn = index % GRID_COLUMNS === GRID_COLUMNS - 1;

    return (
      <Pressable
        style={[styles.tile, { width: tileSize, height: tileSize, marginRight: isLastColumn ? 0 : GRID_GAP }]}
        onPress={() => setSelectedPost(item)}
      >
        {thumbnail && !isVideoUrl(thumbnail) ? (
          <CachedImage source={{ uri: thumbnail }} style={styles.tileImage} contentFit="cover" />
        ) : (
          <View style={styles.tileFallback}>
            <Text style={styles.tileFallbackText}>{item.type === 'reel' ? 'REEL' : 'POST'}</Text>
          </View>
        )}
        {item.media_urls?.length > 1 ? (
          <View style={styles.stackBadge}>
            <Text style={styles.stackBadgeText}>{item.media_urls.length}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  }, [tileSize]);

  const renderEmpty = () => (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyTitle}>No saved posts yet</Text>
      <Text style={styles.emptyText}>Save posts from the feed or seller profiles and they will appear here.</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <View style={[styles.hero, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backArrow}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Saved Posts</Text>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.countPill}>
          <Text style={styles.countText}>{posts.length} saved {posts.length === 1 ? 'post' : 'posts'}</Text>
        </View>
      </View>

      {loading && !posts.length ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.centerText}>Loading saved posts...</Text>
        </View>
      ) : error && !posts.length ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => load(true)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderGridItem}
          numColumns={GRID_COLUMNS}
          onEndReached={loadMore}
          onEndReachedThreshold={0.45}
          windowSize={7}
          maxToRenderPerBatch={12}
          removeClippedSubviews
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} />}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={loading && posts.length ? <ActivityIndicator style={styles.footerLoader} color={Colors.primary} /> : null}
          contentContainerStyle={posts.length ? styles.gridContent : styles.emptyContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal visible={Boolean(selectedPost)} animationType="slide" onRequestClose={closeSelectedPost}>
        <View style={styles.modalScreen}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
          <View style={[styles.modalHeader, { paddingTop: insets.top + 8 }]}>
            <Text style={styles.modalTitle}>Saved Post</Text>
            <TouchableOpacity style={styles.closeButton} onPress={closeSelectedPost}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
          {selectedPost ? (
            <FlatList
              data={[selectedPost]}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <PostCard
                  post={item}
                  onDeleted={handleRemovePost}
                  onSavedChange={(postId, saved) => {
                    if (!saved) handleRemovePost(postId);
                  }}
                />
              )}
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.gray50 },
  hero: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 30,
    color: Colors.white,
    lineHeight: 36,
    marginTop: -2,
    fontWeight: '800',
  },
  title: { fontSize: 24, fontWeight: '900', color: Colors.white, marginLeft: Spacing[2] },
  summaryRow: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    backgroundColor: Colors.gray50,
  },
  countPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
  },
  countText: { color: Colors.primary, fontSize: FontSize.xs, fontWeight: '900' },
  gridContent: { paddingBottom: 120 },
  emptyContent: { flexGrow: 1 },
  tile: {
    marginBottom: GRID_GAP,
    backgroundColor: Colors.gray100,
    overflow: 'hidden',
  },
  tileImage: { width: '100%', height: '100%' },
  tileFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.ink,
  },
  tileFallbackText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: '900',
  },
  stackBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  stackBadgeText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[8],
  },
  centerText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: Spacing[2],
    lineHeight: 20,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[8],
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: 6,
    textAlign: 'center',
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: Spacing[3],
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[2],
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  retryText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  footerLoader: { marginVertical: Spacing[5] },
  modalScreen: { flex: 1, backgroundColor: Colors.gray50 },
  modalHeader: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray200,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  closeButton: {
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
    paddingHorizontal: Spacing[3],
    paddingVertical: 7,
  },
  closeText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  modalContent: { paddingBottom: 40 },
});
