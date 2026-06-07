import api from '@/services/api/axiosInstance';
import type { DetailedOrder, WishlistCollectionDto, WishlistItemDto } from '@/types/orderWishlist.types';

const getMessage = (error: any, fallback: string) => error?.response?.data?.message || error?.message || fallback;

const normalizeWishlistItem = (item: any): WishlistItemDto => ({
  ...item,
  id: String(item?.id ?? item?.product_id ?? ''),
  product_id: String(item?.product_id ?? item?.id ?? ''),
  product: {
    ...(item?.product ?? {}),
    price: Number(item?.product?.price ?? 0),
    original_price: item?.product?.original_price ?? null,
    in_stock: Boolean(item?.product?.in_stock),
  },
});

const normalizeWishlistCollection = (collection: any): WishlistCollectionDto => ({
  ...collection,
  id: String(collection?.id ?? ''),
  name: String(collection?.name ?? ''),
  item_count: Number(collection?.item_count ?? 0),
  product_ids: Array.isArray(collection?.product_ids)
    ? collection.product_ids.map((productId: unknown) => String(productId))
    : [],
  preview_images: Array.isArray(collection?.preview_images)
    ? collection.preview_images.filter(Boolean).map((image: unknown) => String(image))
    : [],
});

export const orderWishlistService = {
  async getOrders(filter?: 'active' | 'delivered' | 'cancelled'): Promise<DetailedOrder[]> {
    try {
      const response = await api.get('/account/orders/detailed', { params: filter ? { status: filter } : {} });
      return response.data.data.orders ?? [];
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load orders.'));
    }
  },

  async cancelOrder(orderId: string) {
    try {
      await api.post(`/account/orders/${orderId}/cancel`);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to cancel order.'));
    }
  },

  async reorder(orderId: string) {
    try {
      await api.post(`/account/orders/${orderId}/reorder`);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to reorder.'));
    }
  },

  async rateOrder(orderId: string, payload: { rating: number; review?: string; productId?: string }) {
    try {
      await api.post(`/account/orders/${orderId}/rating`, payload);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to submit review.'));
    }
  },

  async getWishlist(): Promise<WishlistItemDto[]> {
    try {
      const response = await api.get('/account/wishlist');
      return (response.data.data.items ?? []).map(normalizeWishlistItem);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load wishlist.'));
    }
  },

  async removeWishlist(productId: string) {
    try {
      await api.delete(`/products/${productId}/wishlist`);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to remove wishlist item.'));
    }
  },

  async addWishlistToCart(productId: string, quantity = 1) {
    try {
      await api.post('/account/cart/add', { productId, quantity });
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to add item to cart.'));
    }
  },

  async getWishlistCollections(): Promise<WishlistCollectionDto[]> {
    try {
      const response = await api.get('/account/wishlist/collections');
      return (response.data.data.collections ?? []).map(normalizeWishlistCollection);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load wishlist collections.'));
    }
  },

  async createWishlistCollection(name: string): Promise<WishlistCollectionDto> {
    try {
      const response = await api.post('/account/wishlist/collections', { name });
      return normalizeWishlistCollection(response.data.data.collection);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to create collection.'));
    }
  },

  async saveWishlistItemToCollection(collectionId: string, productId: string) {
    try {
      await api.post('/account/wishlist/collections/items', { collectionId, productId });
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to save item to collection.'));
    }
  },
};
