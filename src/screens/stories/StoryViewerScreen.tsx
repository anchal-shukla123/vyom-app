import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { useStoryActions, useStoryViewers } from '@/hooks/useStories';
import { useUser } from '@/store/authStore';
import { useStoryViewerStore } from '@/store/storyViewerStore';
import { Story, StoryFeedGroup, StoryOverlay } from '@/types/story.types';

const QUICK_REACTIONS = ['🔥', '❤️', '😍', '👏', '😮', '🙌'];
const TICK_MS = 80;

const parseGroups = (value: unknown): StoryFeedGroup[] => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || typeof raw !== 'string') return [];
  try {
    return JSON.parse(decodeURIComponent(raw));
  } catch {
    return [];
  }
};

const OverlayRenderer = ({ overlays }: { overlays: StoryOverlay[] }) => (
  <>
    {overlays.map((overlay) => (
      <View
        key={overlay.id}
        pointerEvents="none"
        style={[
          styles.overlay,
          {
            left: `${overlay.x * 100}%`,
            top: `${overlay.y * 100}%`,
            transform: [{ scale: overlay.scale }, { rotate: `${overlay.rotation}deg` }],
          },
        ]}
      >
        <Text
          style={[
            overlay.type === 'text' ? styles.overlayText : styles.stickerText,
            overlay.type === 'text' && {
              color: overlay.style?.color ?? Colors.white,
              fontSize: overlay.style?.fontSize ?? 28,
              textAlign: overlay.style?.align ?? 'center',
            },
          ]}
        >
          {overlay.content}
        </Text>
      </View>
    ))}
  </>
);

const Progress = ({ count, index, progress }: { count: number; index: number; progress: number }) => (
  <View style={styles.progressRow}>
    {Array.from({ length: count }).map((_, itemIndex) => (
      <View key={itemIndex} style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${(itemIndex < index ? 1 : itemIndex === index ? progress : 0) * 100}%` },
          ]}
        />
      </View>
    ))}
  </View>
);

const ViewersSheet = ({ storyId, onClose }: { storyId: string; onClose: () => void }) => {
  const { viewers, loading } = useStoryViewers(storyId, true);

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHandle} />
      <Text style={styles.sheetTitle}>Viewers</Text>
      {loading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : (
        <FlatList
          data={viewers}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Text style={styles.emptyText}>No views yet</Text>}
          renderItem={({ item }) => (
            <View style={styles.viewerRow}>
              {item.profilePicture ? (
                <Image source={{ uri: item.profilePicture }} style={styles.viewerAvatar} />
              ) : (
                <View style={[styles.viewerAvatar, styles.viewerAvatarFallback]}>
                  <Text style={styles.viewerInitial}>{item.name[0]?.toUpperCase()}</Text>
                </View>
              )}
              <Text style={styles.viewerName}>{item.name}</Text>
              {item.emoji ? <Text style={styles.viewerEmoji}>{item.emoji}</Text> : null}
            </View>
          )}
        />
      )}
      <TouchableOpacity style={styles.sheetClose} onPress={onClose}>
        <Text style={styles.sheetCloseText}>Close</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function StoryViewerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const user = useUser();
  const storedGroups = useStoryViewerStore((state) => state.groups);
  const groups = useMemo(
    () => (storedGroups.length > 0 ? storedGroups : parseGroups(params.groups)),
    [params.groups, storedGroups],
  );
  const initialGroupIndex = Number(Array.isArray(params.initialGroupIndex) ? params.initialGroupIndex[0] : params.initialGroupIndex) || 0;
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [reply, setReply] = useState('');
  const startRef = useRef(Date.now());
  const { markViewed, react, remove } = useStoryActions();

  const currentGroup = groups[groupIndex];
  const currentStory: Story | undefined = currentGroup?.stories[storyIndex];
  const isOwnStory = !!currentStory && currentStory.authorId === user?.id;
  const duration = Math.max(2500, currentStory?.duration || 5000);

  const goNext = () => {
    if (!currentStory) return router.back();
    markViewed(currentStory.id, Date.now() - startRef.current);
    if (storyIndex < currentGroup.stories.length - 1) {
      setStoryIndex((value) => value + 1);
      return;
    }
    if (groupIndex < groups.length - 1) {
      setGroupIndex((value) => value + 1);
      setStoryIndex(0);
      return;
    }
    router.back();
  };

  const goPrev = () => {
    if (storyIndex > 0) {
      setStoryIndex((value) => value - 1);
      return;
    }
    if (groupIndex > 0) {
      setGroupIndex((value) => value - 1);
      setStoryIndex(0);
    }
  };

  useEffect(() => {
    if (!currentStory) return;
    startRef.current = Date.now();
    setProgress(0);
  }, [currentStory?.id]);

  useEffect(() => {
    if (!currentStory || paused || showViewers || showReactions) return;
    const timer = setInterval(() => {
      const nextProgress = Math.min((Date.now() - startRef.current) / duration, 1);
      setProgress(nextProgress);
      if (nextProgress >= 1) goNext();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [currentStory?.id, duration, paused, showReactions, showViewers]);

  if (!currentStory || !currentGroup) {
    return (
      <SafeAreaView style={styles.root}>
        <Text style={styles.emptyText}>Story unavailable</Text>
      </SafeAreaView>
    );
  }

  const sendReaction = async (emoji: string) => {
    try {
      setShowReactions(false);
      await react(currentStory.id, emoji);
    } catch (err: any) {
      Alert.alert('Could not react', err.message ?? 'Please try again.');
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete story?', 'This removes it from your active stories.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(currentStory.id);
            router.back();
          } catch (err: any) {
            Alert.alert('Delete failed', err.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.mediaWrap}>
        <Image source={{ uri: currentStory.thumbnailUrl || currentStory.mediaUrl }} style={styles.media} resizeMode="cover" />
        {currentStory.mediaType === 'VIDEO' && (
          <View style={styles.videoNotice}>
            <Text style={styles.videoNoticeText}>Video story</Text>
          </View>
        )}
        <OverlayRenderer overlays={currentStory.overlays || []} />
        <TouchableOpacity style={styles.leftTap} onPress={goPrev} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
        <TouchableOpacity style={styles.rightTap} onPress={goNext} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
      </View>

      <View style={styles.topUi}>
        <Progress count={currentGroup.stories.length} index={storyIndex} progress={progress} />
        <View style={styles.authorRow}>
          {currentGroup.author.profilePicture ? (
            <Image source={{ uri: currentGroup.author.profilePicture }} style={styles.authorAvatar} />
          ) : (
            <View style={[styles.authorAvatar, styles.authorFallback]}>
              <Text style={styles.authorInitial}>{currentGroup.author.name[0]?.toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.authorText}>
            <Text style={styles.authorName}>{currentGroup.author.name}</Text>
            <Text style={styles.timeText}>{new Date(currentStory.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
          {isOwnStory ? (
            <TouchableOpacity style={styles.smallButton} onPress={() => setShowViewers(true)}>
              <Text style={styles.smallButtonText}>{currentStory.viewCount} views</Text>
            </TouchableOpacity>
          ) : null}
          {isOwnStory ? (
            <TouchableOpacity style={styles.closeButton} onPress={handleDelete}>
              <Text style={styles.closeText}>⋯</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        </View>
      </View>

      {currentStory.music ? (
        <View style={styles.musicBadge}>
          <Text style={styles.musicText}>♪ {currentStory.music.title} · {currentStory.music.artist}</Text>
        </View>
      ) : null}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.bottomUi}>
        {showReactions ? (
          <View style={styles.reactionRow}>
            {QUICK_REACTIONS.map((emoji) => (
              <TouchableOpacity key={emoji} style={styles.reactionButton} onPress={() => sendReaction(emoji)}>
                <Text style={styles.reactionText}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.replyRow}>
            <TextInput
              value={reply}
              onChangeText={setReply}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              placeholder={isOwnStory ? 'Your story' : 'Reply to story'}
              editable={!isOwnStory}
              placeholderTextColor="rgba(255,255,255,0.58)"
              style={styles.replyInput}
            />
            {!isOwnStory && (
              <TouchableOpacity style={styles.reactToggle} onPress={() => setShowReactions(true)}>
                <Text style={styles.reactToggleText}>😊</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </KeyboardAvoidingView>

      {showViewers ? <ViewersSheet storyId={currentStory.id} onClose={() => setShowViewers(false)} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  mediaWrap: { ...StyleSheet.absoluteFillObject, backgroundColor: '#111' },
  media: { width: '100%', height: '100%' },
  videoNotice: { position: 'absolute', alignSelf: 'center', top: '48%', backgroundColor: 'rgba(0,0,0,0.56)', borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  videoNoticeText: { color: Colors.white, fontWeight: '800' },
  overlay: { position: 'absolute', maxWidth: '78%' },
  overlayText: { fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 5 },
  stickerText: { fontSize: 48 },
  leftTap: { position: 'absolute', left: 0, top: 90, bottom: 120, width: '35%' },
  rightTap: { position: 'absolute', right: 0, top: 90, bottom: 120, width: '65%' },
  topUi: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: Spacing[2] },
  progressRow: { flexDirection: 'row', gap: 4, paddingHorizontal: Spacing[3] },
  progressTrack: { flex: 1, height: 3, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.white },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], padding: Spacing[3] },
  authorAvatar: { width: 38, height: 38, borderRadius: Radius.full },
  authorFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary },
  authorInitial: { color: Colors.white, fontWeight: '900' },
  authorText: { flex: 1 },
  authorName: { color: Colors.white, fontWeight: '900', fontSize: FontSize.sm },
  timeText: { color: 'rgba(255,255,255,0.68)', fontSize: FontSize.xs },
  smallButton: { backgroundColor: 'rgba(0,0,0,0.42)', borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 7 },
  smallButtonText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '800' },
  closeButton: { width: 34, height: 34, borderRadius: Radius.full, backgroundColor: 'rgba(0,0,0,0.42)', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: Colors.white, fontSize: 22, lineHeight: 24, fontWeight: '700' },
  musicBadge: { position: 'absolute', left: Spacing[4], bottom: 94, maxWidth: '70%', backgroundColor: 'rgba(0,0,0,0.48)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  musicText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '800' },
  bottomUi: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], padding: Spacing[4] },
  replyInput: { flex: 1, height: 44, borderRadius: Radius.full, borderWidth: 1, borderColor: 'rgba(255,255,255,0.36)', color: Colors.white, paddingHorizontal: Spacing[4], backgroundColor: 'rgba(0,0,0,0.24)' },
  reactToggle: { width: 44, height: 44, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  reactToggleText: { fontSize: 22 },
  reactionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', padding: Spacing[4] },
  reactionButton: { width: 48, height: 48, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  reactionText: { fontSize: 25 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '55%', backgroundColor: Colors.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing[4] },
  sheetHandle: { alignSelf: 'center', width: 42, height: 4, borderRadius: Radius.full, backgroundColor: Colors.gray300, marginBottom: Spacing[3] },
  sheetTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textPrimary, marginBottom: Spacing[3] },
  viewerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], paddingVertical: Spacing[2] },
  viewerAvatar: { width: 38, height: 38, borderRadius: Radius.full },
  viewerAvatarFallback: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  viewerInitial: { color: Colors.white, fontWeight: '900' },
  viewerName: { flex: 1, color: Colors.textPrimary, fontWeight: '700' },
  viewerEmoji: { fontSize: 20 },
  sheetClose: { backgroundColor: Colors.primary, borderRadius: Radius.lg, padding: Spacing[3], alignItems: 'center', marginTop: Spacing[3] },
  sheetCloseText: { color: Colors.white, fontWeight: '900' },
  emptyText: { color: Colors.white, textAlign: 'center' },
});
