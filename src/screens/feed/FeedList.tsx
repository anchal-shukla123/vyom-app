import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, FontSize, Spacing } from '@/constants';
import PostCard from '@/components/feed/PostCard';
import ReelCard from '@/components/feed/ReelCard';
import { useFeed } from '@/hooks/useFeed';
import { useAppTheme } from '@/store/themeStore';
import { FeedPost } from '@/types/feed.types';

interface Props {
  fetcher: (limit: number, cursor?: string) => Promise<FeedPost[]>;
  emptyTitle: string;
  emptySubtitle?: string;
  limit?: number;
  reelsOnly?: boolean;
}

export default function FeedList({
  fetcher,
  emptyTitle,
  emptySubtitle,
  limit = 20,
  reelsOnly = false,
}: Props) {
  const appTheme = useAppTheme();
  const { posts, loading, refreshing, hasMore, error, refresh, loadMore, removePost } =
    useFeed(fetcher, limit);

  const renderItem = useCallback(({ item }: { item: FeedPost }) => {
    if (item.type === 'reel') {
      return <ReelCard post={item} compact={!reelsOnly} />;
    }
    return <PostCard post={item} onDeleted={removePost} />;
  }, [removePost, reelsOnly]);

  const ListFooter = () => {
    if (loading && posts.length > 0) return <ActivityIndicator style={styles.loader} color={Colors.primary} />;
    if (!hasMore && posts.length > 0) {
      return (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: appTheme.colors.subtle }]}>You're all caught up</Text>
        </View>
      );
    }
    return null;
  };

  if (loading && posts.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: appTheme.colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[styles.mutedText, { color: appTheme.colors.subtle }]}>Loading feed...</Text>
      </View>
    );
  }

  if (error && posts.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: appTheme.colors.background }]}>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.retryText} onPress={refresh}>Tap to retry</Text>
      </View>
    );
  }

  if (!loading && posts.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: appTheme.colors.background }]}>
        <Text style={[styles.emptyTitle, { color: appTheme.colors.text }]}>{emptyTitle}</Text>
        {emptySubtitle ? <Text style={[styles.emptySubtitle, { color: appTheme.colors.muted }]}>{emptySubtitle}</Text> : null}
      </View>
    );
  }

  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      onEndReached={loadMore}
      onEndReachedThreshold={0.45}
      windowSize={7}
      maxToRenderPerBatch={6}
      removeClippedSubviews
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} progressBackgroundColor={appTheme.colors.surface} />}
      ListFooterComponent={ListFooter}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, { backgroundColor: appTheme.colors.background }]}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 96, backgroundColor: Colors.gray50 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing[2],
    padding: Spacing[8],
    backgroundColor: Colors.white,
  },
  mutedText: { color: Colors.textTertiary, fontSize: FontSize.sm },
  errorText: { color: Colors.error, fontSize: FontSize.sm, textAlign: 'center', lineHeight: 20 },
  retryText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '800', marginTop: Spacing[2] },
  emptyTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  emptySubtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  loader: { marginVertical: Spacing[5] },
  footer: { paddingVertical: Spacing[6], alignItems: 'center' },
  footerText: { color: Colors.textTertiary, fontSize: FontSize.sm },
});
