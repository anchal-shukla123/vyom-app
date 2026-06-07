import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';
import {
  createStory,
  deleteStory,
  fetchStoryFeed,
  fetchStoryViewers,
  markStoryViewed,
  reactToStory,
} from '@/services/storyService';
import { useAuthStore } from '@/store/authStore';
import { Story, StoryFeedGroup, StoryViewer } from '@/types/story.types';

interface StoryFeedState {
  ownerId: string | null;
  groups: StoryFeedGroup[];
  setOwner: (userId: string | null) => void;
  setGroups: (groups: StoryFeedGroup[]) => void;
  upsertStory: (story: Story) => void;
  removeStory: (storyId: string) => void;
}

const isActiveStory = (story: Story) => {
  const expiresAt = new Date(story.expiresAt).getTime();
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
};

const normalizeGroups = (groups: StoryFeedGroup[]) =>
  groups
    .map((group) => {
      const stories = group.stories
        .filter(isActiveStory)
        .filter((story, index, list) => list.findIndex((candidate) => candidate.id === story.id) === index)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      return {
        ...group,
        stories,
        count: stories.length,
        hasUnseen: stories.some((story) => !story.viewed),
      };
    })
    .filter((group) => group.stories.length > 0);

const sortGroups = (groups: StoryFeedGroup[]) =>
  normalizeGroups(groups).sort((a, b) => Number(b.hasUnseen) - Number(a.hasUnseen));

export const useStoryFeedStore = create<StoryFeedState>()((set) => ({
  ownerId: null,
  groups: [],
  setOwner: (userId) =>
    set((state) => {
      if (state.ownerId === userId) return {};
      return { ownerId: userId, groups: [] };
    }),
  setGroups: (groups) => set({ groups: sortGroups(groups) }),
  upsertStory: (story) =>
    set((state) => {
      const activeGroups = normalizeGroups(state.groups);
      const nextGroups = activeGroups.filter((group) => group.author.id !== story.author.id);
      const currentGroup = activeGroups.find((group) => group.author.id === story.author.id);
      const stories = [
        ...(currentGroup?.stories.filter((item) => item.id !== story.id) ?? []),
        story,
      ];

      return {
        groups: sortGroups([
          {
            author: story.author,
            stories,
            hasUnseen: true,
            count: stories.length,
          },
          ...nextGroups,
        ]),
      };
    }),
  removeStory: (storyId) =>
    set((state) => ({
      groups: sortGroups(state.groups.map((group) => ({
        ...group,
        stories: group.stories.filter((story) => story.id !== storyId),
      }))),
    })),
}));

export const useStoryFeed = () => {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const groups = useStoryFeedStore((state) => state.groups);
  const setOwner = useStoryFeedStore((state) => state.setOwner);
  const setGroups = useStoryFeedStore((state) => state.setGroups);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const nextGroups = await fetchStoryFeed();
      setGroups(nextGroups);
    } catch (err: any) {
      setError(err.message ?? 'Could not load stories.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setGroups]);

  useEffect(() => {
    setOwner(userId);
    if (userId) {
      load();
    } else {
      setLoading(false);
      setRefreshing(false);
    }
  }, [load, setOwner, userId]);

  return { groups, loading, refreshing, error, reload: load };
};

export const useCreateStory = () => {
  const [loading, setLoading] = useState(false);
  const upsertStory = useStoryFeedStore((state) => state.upsertStory);
  const mutateAsync = useCallback(async (payload: Parameters<typeof createStory>[0]) => {
    setLoading(true);
    try {
      const story = await createStory(payload);
      upsertStory(story);
      return story;
    } finally {
      setLoading(false);
    }
  }, [upsertStory]);
  return { mutateAsync, loading };
};

export const useStoryActions = () => {
  const removeFromFeed = useStoryFeedStore((state) => state.removeStory);

  const remove = useCallback(async (storyId: string) => {
    await deleteStory(storyId);
    removeFromFeed(storyId);
  }, [removeFromFeed]);

  return {
    markViewed: markStoryViewed,
    react: reactToStory,
    remove,
  };
};

export const useStoryViewers = (storyId: string, enabled: boolean) => {
  const [viewers, setViewers] = useState<StoryViewer[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !storyId) return;
    setLoading(true);
    fetchStoryViewers(storyId)
      .then(setViewers)
      .catch(() => setViewers([]))
      .finally(() => setLoading(false));
  }, [enabled, storyId]);

  return { viewers, loading };
};
