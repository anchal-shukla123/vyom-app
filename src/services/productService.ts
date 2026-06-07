import api from '@/services/api/axiosInstance';
import {
  Product,
  ProductReview,
  ProductSort,
  TryOnOverlay,
  TryOnSession,
} from '@/types/product.types';

const getApiErrorMessage = (error: any) =>
  normalizeProductErrorMessage(error?.response?.data?.message || error?.message);

const normalizeProductErrorMessage = (message?: string) => {
  if (!message) return 'Unable to load products.';

  if (/timeout|Network Error/i.test(message)) {
    return 'AI try-on is taking longer than expected. Please check your connection and try again.';
  }

  if (/quota|rate limit|RESOURCE_EXHAUSTED|free_tier_requests/i.test(message)) {
    return 'AI try-on quota is exhausted. Please wait a minute and try again.';
  }

  return message;
};

let isTryOnRequestPending = false;
const TRY_ON_REQUEST_TIMEOUT_MS = 120_000;

export const productService = {
  async getFeatured(limit = 8, params?: {
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<{ products: Product[] }> {
    try {
      const response = await api.get('/products/featured', { params: { limit, ...params } });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getForYou(params: {
    latitude?: number | null;
    longitude?: number | null;
    limit?: number;
  }): Promise<{ products: Product[] }> {
    try {
      const response = await api.get('/products/for-you', { params });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getProducts(params: {
    category?: string;
    search?: string;
    sort?: ProductSort;
    limit?: number;
    offset?: number;
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<{ products: Product[] }> {
    try {
      const response = await api.get('/products', { params });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getCategories(): Promise<{ categories: string[] }> {
    try {
      const response = await api.get('/products/categories');
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getProduct(productId: string, params?: {
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<{ product: Product; reviews: ProductReview[]; similarProducts: Product[] }> {
    try {
      const response = await api.get(`/products/${productId}`, { params });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getTryOnSessions(productId: string): Promise<{ sessions: TryOnSession[] }> {
    try {
      const response = await api.get(`/products/${productId}/try-on-sessions`, { cache: false });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    }
  },

  async createTryOnSession(productId: string, payload: {
    imageBase64: string;
    mimeType: string;
    overlay?: TryOnOverlay;
  }): Promise<{ session: TryOnSession }> {
    if (isTryOnRequestPending) {
      throw new Error('AI try-on is processing your image. Please wait a moment.');
    }

    isTryOnRequestPending = true;

    try {
      const response = await api.post(`/products/${productId}/try-on-sessions`, payload, {
        timeout: TRY_ON_REQUEST_TIMEOUT_MS,
      });
      return response.data.data;
    } catch (error: any) {
      throw new Error(getApiErrorMessage(error));
    } finally {
      isTryOnRequestPending = false;
    }
  },

  addToWishlist: (productId: string, collectionIds?: string[]) =>
    api.post(`/products/${productId}/wishlist`, collectionIds ? { collectionIds } : undefined).then(r => r.data),

  removeFromWishlist: (productId: string) =>
    api.delete(`/products/${productId}/wishlist`).then(r => r.data),
};
