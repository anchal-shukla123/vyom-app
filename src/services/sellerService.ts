import api from '@/services/api/axiosInstance';
import {
  SellerLive,
  SellerPost,
  SellerProduct,
  SellerFollowState,
  SellerProfile,
  SellerReview,
} from '@/types/seller.types';
import { StoryFeedGroup } from '@/types/story.types';
import { prepareImageForUpload } from '@/utils/mediaUpload';

const getApiErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

export const sellerService = {
  getProfile: async (sellerId: string): Promise<SellerProfile> => {
    try {
      const response = await api.get(`/sellers/${sellerId}`);
      return response.data.data.seller;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  getProducts: async (sellerId: string, offset = 0): Promise<SellerProduct[]> => {
    try {
      const response = await api.get(`/sellers/${sellerId}/products`, {
        params: { offset, limit: 24 },
      });
      return response.data.data.products ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  getReviews: async (sellerId: string): Promise<SellerReview[]> => {
    try {
      const response = await api.get(`/sellers/${sellerId}/reviews`);
      return response.data.data.reviews ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  getPosts: async (sellerId: string): Promise<SellerPost[]> => {
    try {
      const response = await api.get(`/sellers/${sellerId}/posts`);
      return response.data.data.posts ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  getStories: async (sellerId: string): Promise<StoryFeedGroup | null> => {
    try {
      const response = await api.get(`/sellers/${sellerId}/stories`);
      return response.data.data.group ?? null;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  getLives: async (sellerId: string): Promise<SellerLive[]> => {
    try {
      const response = await api.get(`/sellers/${sellerId}/lives`);
      return response.data.data.lives ?? [];
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  setFollowing: async (sellerId: string, follow: boolean): Promise<SellerFollowState> => {
    try {
      const response = follow
        ? await api.post(`/sellers/${sellerId}/follow`)
        : await api.delete(`/sellers/${sellerId}/follow`);
      return {
        following: Boolean(response.data.data.following),
        followers_count: Number(response.data.data.followers_count ?? 0),
      };
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  uploadProfilePhoto: async (
    sellerId: string,
    uri: string,
    dimensions?: { width?: number; height?: number },
  ): Promise<string> => {
    try {
      const image = await prepareImageForUpload(uri, {
        width: dimensions?.width,
        height: dimensions?.height,
        maxDimension: 512,
        quality: 0.75,
      });
      const response = await api.patch(`/sellers/${sellerId}/photo`, {
        base64: image.base64,
        mimeType: image.mimeType,
      });
      return response.data.data.profile_photo_url;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },
};
