import api from '@/services/api/axiosInstance';
import { CreatePostPayload, Post, MediaItem } from '@/types/database.types';
import { prepareImageForUpload, prepareVideoForUpload } from '@/utils/mediaUpload';

const getApiErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

const readMediaItemsForApi = async (items: MediaItem[]) => {
  const mediaItems = [];

  for (const item of items) {
    if (item.type === 'image') {
      const image = await prepareImageForUpload(item.uri, {
        width: item.width,
        height: item.height,
      });

      mediaItems.push({
        base64: image.base64,
        type: item.type,
        mimeType: image.mimeType,
      });
      continue;
    }

    const video = await prepareVideoForUpload(item.uri);

    mediaItems.push({
      base64: video.base64,
      type: item.type,
      mimeType: video.mimeType,
    });
  }

  return mediaItems;
};

export const createPost = async (
  userId: string,
  payload: CreatePostPayload,
): Promise<Post> => {
  try {
    const mediaItems = await readMediaItemsForApi(payload.mediaItems);
    const response = await api.post('/posts', {
      mode: payload.mode,
      caption: payload.caption,
      hashtags: payload.hashtags,
      productId: payload.productId,
      allowComments: payload.allowComments,
      shareToFeed: payload.shareToFeed,
      squadDeal: payload.squadDeal,
      mediaItems,
    });

    return response.data.data.post as Post;
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const fetchMyProducts = async (sellerId: string) => {
  try {
    const response = await api.get('/posts/products/me');
    return response.data.data.products ?? [];
  } catch (error: any) {
    console.warn('fetchMyProducts:', getApiErrorMessage(error));
    return [];
  }
};

export const startLiveStream = async (sellerId: string, title: string) => {
  try {
    const response = await api.post('/livestream/sessions', { title });
    return response.data.data.session;
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const createProduct = async (
  sellerId: string,
  name: string,
  price: number,
  stock: number,
  imageItems: MediaItem[],
  category?: string,
  description?: string,
  highlights?: Record<string, string>,
) => {
  try {
    const mediaItems = await readMediaItemsForApi(
      imageItems.map((item) => ({ ...item, type: 'image' as const })),
    );

    const response = await api.post('/posts/products', {
      name,
      price,
      stock,
      category: category ?? null,
      description: description ?? null,
      highlights: highlights ?? {},
      mediaItems,
    });

    return response.data.data.product;
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const fetchFeedPosts = async (limit = 20) => {
  try {
    const response = await api.get('/posts', { params: { limit } });
    return response.data.data.posts ?? [];
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};

export const fetchMyPosts = async (userId: string) => {
  try {
    const response = await api.get('/posts/me');
    return response.data.data.posts ?? [];
  } catch (error: any) {
    throw new Error(getApiErrorMessage(error));
  }
};
