import React, { useCallback, useRef } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { useStoryFeed } from '@/hooks/useStories';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import { useStoryViewerStore } from '@/store/storyViewerStore';
import { StoryFeedGroup } from '@/types/story.types';

const RING_SIZE = 66;
const AVATAR_SIZE = 56;

const StoryItem = ({
  group,
  index,
  groups,
}: {
  group: StoryFeedGroup;
  index: number;
  groups: StoryFeedGroup[];
}) => {
  const router = useRouter();
  const appTheme = useAppTheme();
  const setViewerGroups = useStoryViewerStore((state) => state.setGroups);
  const firstName = group.author.name.split(' ')[0] || 'Story';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      style={styles.item}
      onPress={() => {
        setViewerGroups(groups);
        router.push({
          pathname: '/story-viewer',
          params: { initialGroupIndex: String(index) },
        });
      }}
    >
      <View style={[styles.ring, group.hasUnseen ? styles.ringUnseen : styles.ringSeen]}>
        {group.author.profilePicture ? (
          <Image source={{ uri: group.author.profilePicture }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.initial}>{firstName[0]?.toUpperCase()}</Text>
          </View>
        )}
      </View>
      {group.count > 1 && (
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{group.count}</Text>
        </View>
      )}
      <Text
        style={[
          styles.label,
          { color: group.hasUnseen ? appTheme.colors.text : appTheme.colors.subtle },
        ]}
        numberOfLines={1}
      >
        {firstName}
      </Text>
    </TouchableOpacity>
  );
};

export default function StoryRing() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const { groups, loading, reload } = useStoryFeed();
  const user = useAuthStore((state) => state.user);
  const hasHandledInitialFocus = useRef(false);
  const canCreateStory = user?.role === 'seller';
  const ownGroup = groups.find((group) => group.author.id === user?.id);
  const displayGroups = ownGroup ? groups.filter((group) => group.author.id !== user?.id) : groups;
  const viewerGroups = ownGroup ? [ownGroup, ...displayGroups] : displayGroups;

  useFocusEffect(
    useCallback(() => {
      if (!hasHandledInitialFocus.current) {
        hasHandledInitialFocus.current = true;
        return;
      }

      reload(true);
    }, [reload]),
  );

  return (
    <View style={[styles.container, { backgroundColor: appTheme.colors.surface, borderBottomColor: appTheme.colors.border }]}>
      <FlatList
        data={displayGroups}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.author.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={(canCreateStory || ownGroup) ? (
          <TouchableOpacity
            activeOpacity={0.82}
            style={styles.item}
            onPress={() => {
              if (ownGroup) {
                useStoryViewerStore.getState().setGroups(viewerGroups);
                router.push({
                  pathname: '/story-viewer',
                  params: { initialGroupIndex: '0' },
                });
                return;
              }
              router.push('/create-story');
            }}
          >
            <View style={[styles.ring, ownGroup ? (ownGroup.hasUnseen ? styles.ringUnseen : styles.ringSeen) : styles.addRing]}>
              {ownGroup?.author.profilePicture ? (
                <Image source={{ uri: ownGroup.author.profilePicture }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, ownGroup ? styles.avatarFallback : styles.addAvatar]}>
                  <Text style={ownGroup ? styles.initial : styles.addIcon}>
                    {ownGroup ? ownGroup.author.name[0]?.toUpperCase() : '+'}
                  </Text>
                </View>
              )}
            </View>
            {ownGroup && ownGroup.count > 1 && (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{ownGroup.count}</Text>
              </View>
            )}
            <Text style={[styles.label, { color: appTheme.colors.text }]} numberOfLines={1}>Your story</Text>
          </TouchableOpacity>
        ) : null}
        ListFooterComponent={loading ? <ActivityIndicator color={Colors.primary} style={styles.loader} /> : null}
        renderItem={({ item }) => (
          <StoryItem
            group={item}
            index={viewerGroups.findIndex((group) => group.author.id === item.author.id)}
            groups={viewerGroups}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing[2],
  },
  list: { gap: Spacing[3], paddingHorizontal: Spacing[3], alignItems: 'center' },
  item: { width: RING_SIZE + 10, alignItems: 'center', position: 'relative' },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    padding: 3,
  },
  ringUnseen: { borderColor: Colors.primary },
  ringSeen: { borderColor: Colors.gray300 },
  addRing: { borderColor: Colors.primaryBorder, borderStyle: 'dashed' },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 },
  avatarFallback: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  addAvatar: { backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  initial: { color: Colors.white, fontSize: FontSize.lg, fontWeight: '800' },
  addIcon: { color: Colors.primary, fontSize: 30, fontWeight: '900', marginTop: -2 },
  countBadge: {
    position: 'absolute',
    top: 0,
    right: 2,
    minWidth: 20,
    height: 20,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  countText: { color: Colors.white, fontSize: 10, fontWeight: '800' },
  label: { marginTop: 5, maxWidth: RING_SIZE + 10, fontSize: FontSize.xs, fontWeight: '700' },
  loader: { width: 36 },
});
