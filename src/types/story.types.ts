export type StoryMediaType = 'IMAGE' | 'VIDEO';
export type StoryAudience = 'ALL' | 'FOLLOWERS' | 'CLOSE_FRIENDS';
export type OverlayType = 'text' | 'sticker';

export interface StoryOverlay {
  id: string;
  type: OverlayType;
  content: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  style?: {
    fontSize?: number;
    color?: string;
    backgroundColor?: string;
    bold?: boolean;
    align?: 'left' | 'center' | 'right';
  };
}

export interface StoryMusic {
  trackId: string;
  title: string;
  artist: string;
  artworkUrl?: string;
  previewUrl?: string;
  startMs?: number;
  durationMs?: number;
}

export interface StoryAuthor {
  id: string;
  name: string;
  profilePicture: string | null;
}

export interface Story {
  id: string;
  authorId: string;
  author: StoryAuthor;
  mediaUrl: string;
  mediaType: StoryMediaType;
  thumbnailUrl?: string | null;
  duration: number;
  expiresAt: string;
  overlays: StoryOverlay[];
  music?: StoryMusic | null;
  audience: StoryAudience;
  viewCount: number;
  reactionCount: number;
  viewed?: boolean;
  createdAt: string;
}

export interface StoryFeedGroup {
  author: StoryAuthor;
  stories: Story[];
  hasUnseen: boolean;
  count: number;
}

export interface StoryViewer {
  id: string;
  name: string;
  profilePicture: string | null;
  watchedMs: number;
  emoji: string | null;
  viewedAt: string;
}

export interface CreatorOverlay extends StoryOverlay {
  isSelected?: boolean;
}

export interface StoryDraft {
  mediaUri: string | null;
  mediaType: StoryMediaType;
  overlays: CreatorOverlay[];
  music: StoryMusic | null;
  audience: StoryAudience;
  duration: number;
}
