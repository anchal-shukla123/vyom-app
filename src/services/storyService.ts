import api from '@/services/api/axiosInstance';
import { Story, StoryAudience, StoryFeedGroup, StoryMediaType, StoryOverlay, StoryViewer } from '@/types/story.types';
import { prepareImageForUpload, prepareVideoForUpload } from '@/utils/mediaUpload';

const DEFAULT_STORY_BACKGROUND_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAANSURBVBhXYxAUFPwPAAGdATO6YStaAAAAAElFTkSuQmCC';

const getApiErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

export const fetchStoryFeed = async (): Promise<StoryFeedGroup[]> => {
  try {
    const response = await api.get('/stories/feed');
    return response.data.data.groups ?? [];
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const createStory = async ({
  mediaUri,
  mediaType,
  mediaWidth,
  mediaHeight,
  overlays,
  music,
  audience,
  duration,
}: {
  mediaUri?: string | null;
  mediaType: StoryMediaType;
  mediaWidth?: number;
  mediaHeight?: number;
  overlays: StoryOverlay[];
  music?: unknown;
  audience: StoryAudience;
  duration: number;
}): Promise<Story> => {
  try {
    const hasPickedMedia = Boolean(mediaUri);
    const preparedImage = hasPickedMedia && mediaType === 'IMAGE'
      ? await prepareImageForUpload(mediaUri!, {
          width: mediaWidth,
          height: mediaHeight,
          maxDimension: 1280,
          quality: 0.72,
        })
      : null;
    const preparedVideo = hasPickedMedia && mediaType === 'VIDEO'
      ? await prepareVideoForUpload(mediaUri!)
      : null;
    const base64 = preparedImage
      ? preparedImage.base64
      : preparedVideo
        ? preparedVideo.base64
        : DEFAULT_STORY_BACKGROUND_BASE64;
    const response = await api.post('/stories', {
      media: { base64 },
      mediaType,
      mimeType: mediaType === 'VIDEO' ? 'video/mp4' : hasPickedMedia ? 'image/jpeg' : 'image/png',
      overlays,
      music,
      audience,
      duration,
    });
    return response.data.data.story as Story;
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const markStoryViewed = async (storyId: string, watchedMs: number) => {
  await api.post(`/stories/${storyId}/view`, { watchedMs }).catch(() => null);
};

export const reactToStory = async (storyId: string, emoji: string) => {
  try {
    await api.post(`/stories/${storyId}/react`, { emoji });
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const deleteStory = async (storyId: string) => {
  try {
    await api.delete(`/stories/${storyId}`);
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const fetchStoryViewers = async (storyId: string): Promise<StoryViewer[]> => {
  try {
    const response = await api.get(`/stories/${storyId}/viewers`);
    return response.data.data.viewers ?? [];
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};
