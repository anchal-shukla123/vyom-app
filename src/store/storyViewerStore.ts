import { create } from 'zustand';
import { StoryFeedGroup } from '@/types/story.types';

interface StoryViewerStore {
  groups: StoryFeedGroup[];
  setGroups: (groups: StoryFeedGroup[]) => void;
  clear: () => void;
}

export const useStoryViewerStore = create<StoryViewerStore>((set) => ({
  groups: [],
  setGroups: (groups) => set({ groups }),
  clear: () => set({ groups: [] }),
}));
