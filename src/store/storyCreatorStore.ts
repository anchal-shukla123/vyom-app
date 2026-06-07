import { create } from 'zustand';
import { CreatorOverlay, StoryAudience, StoryDraft, StoryMediaType, StoryMusic } from '@/types/story.types';

interface StoryCreatorStore extends StoryDraft {
  setMedia: (uri: string, type: StoryMediaType) => void;
  clearMedia: () => void;
  addOverlay: (overlay: Omit<CreatorOverlay, 'id'>) => void;
  updateOverlay: (id: string, patch: Partial<CreatorOverlay>) => void;
  removeOverlay: (id: string) => void;
  selectOverlay: (id: string | null) => void;
  setMusic: (music: StoryMusic | null) => void;
  setAudience: (audience: StoryAudience) => void;
  setDuration: (duration: number) => void;
  reset: () => void;
}

const DEFAULT: StoryDraft = {
  mediaUri: null,
  mediaType: 'IMAGE',
  overlays: [],
  music: null,
  audience: 'FOLLOWERS',
  duration: 5000,
};

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const useStoryCreatorStore = create<StoryCreatorStore>((set) => ({
  ...DEFAULT,
  setMedia: (uri, type) => set({ mediaUri: uri, mediaType: type }),
  clearMedia: () => set({ mediaUri: null }),
  addOverlay: (overlay) =>
    set((state) => ({
      overlays: [
        ...state.overlays.map((item) => ({ ...item, isSelected: false })),
        { ...overlay, id: makeId(), isSelected: true },
      ],
    })),
  updateOverlay: (id, patch) =>
    set((state) => ({
      overlays: state.overlays.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removeOverlay: (id) =>
    set((state) => ({ overlays: state.overlays.filter((item) => item.id !== id) })),
  selectOverlay: (id) =>
    set((state) => ({
      overlays: state.overlays.map((item) => ({ ...item, isSelected: item.id === id })),
    })),
  setMusic: (music) => set({ music }),
  setAudience: (audience) => set({ audience }),
  setDuration: (duration) => set({ duration }),
  reset: () => set(DEFAULT),
}));
