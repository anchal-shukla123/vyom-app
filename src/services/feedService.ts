import api from '@/services/api/axiosInstance';
import { FeedPost } from '@/types/feed.types';

const getApiErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

const fetchFeed = async (path: string, limit: number, cursor?: string): Promise<FeedPost[]> => {
  try {
    const params: Record<string, any> = { limit };
    if (cursor) params.cursor = cursor;
    const response = await api.get(path, { params });
    return response.data.data.posts ?? [];
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const fetchForYouFeed = (limit = 20, cursor?: string) =>
  fetchFeed('/feed/for-you', limit, cursor);

export const fetchFollowingFeed = (limit = 20, cursor?: string) =>
  fetchFeed('/feed/following', limit, cursor);

export const fetchReelsFeed = (limit = 10, cursor?: string) =>
  fetchFeed('/feed/reels', limit, cursor);

export const fetchLocalFeed = (limit = 20, cursor?: string) =>
  fetchFeed('/feed/local', limit, cursor);

export const fetchSavedPosts = (limit = 20, cursor?: string) =>
  fetchFeed('/posts/saved', limit, cursor);

export const toggleLike = async (postId: string, like: boolean) => {
  if (like) await api.post(`/posts/${postId}/like`);
  else await api.delete(`/posts/${postId}/like`);
};

export const toggleSave = async (postId: string, save: boolean) => {
  if (save) await api.post(`/posts/${postId}/save`);
  else await api.delete(`/posts/${postId}/save`);
};

export const deletePost = async (postId: string) => {
  await api.delete(`/posts/${postId}`);
};

export const followSeller = async (sellerId: string) => {
  await api.post(`/posts/sellers/${sellerId}/follow`);
};

export const unfollowSeller = async (sellerId: string) => {
  await api.delete(`/posts/sellers/${sellerId}/follow`);
};
