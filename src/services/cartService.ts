import api from '@/services/api/axiosInstance';
import type { CartDto, CartItemDto } from '@/types/cart.types';

const getMessage = (error: any, fallback: string) => error?.response?.data?.message || error?.message || fallback;

const normalizeCartItem = (item: any): CartItemDto => ({
  id: String(item?.id ?? item?.productId ?? ''),
  productId: String(item?.productId ?? item?.product_id ?? item?.id ?? ''),
  quantity: Number(item?.quantity ?? 0),
  addedAt: String(item?.addedAt ?? item?.created_at ?? ''),
  updatedAt: String(item?.updatedAt ?? item?.updated_at ?? ''),
  availableQuantity: Number(item?.availableQuantity ?? item?.stock ?? 0),
  available: Boolean(item?.available),
  lineTotal: Number(item?.lineTotal ?? 0),
  product: {
    id: String(item?.product?.id ?? item?.productId ?? ''),
    sellerId: item?.product?.sellerId ?? null,
    sellerName: String(item?.product?.sellerName ?? 'Local Shop'),
    name: String(item?.product?.name ?? 'Product'),
    description: item?.product?.description ?? null,
    price: Number(item?.product?.price ?? 0),
    imageUrl: item?.product?.imageUrl ?? null,
    category: item?.product?.category ?? null,
    inStock: Boolean(item?.product?.inStock),
    stock: Number(item?.product?.stock ?? 0),
  },
});

const normalizeCart = (cart: any): CartDto => {
  const items = Array.isArray(cart?.items) ? cart.items.map(normalizeCartItem) : [];
  return {
    items,
    subtotal: Number(cart?.subtotal ?? items.reduce((sum, item) => sum + item.lineTotal, 0)),
    itemCount: Number(cart?.itemCount ?? items.reduce((sum, item) => sum + item.quantity, 0)),
  };
};

export const cartService = {
  async getCart(): Promise<CartDto> {
    try {
      const response = await api.get('/account/cart');
      return normalizeCart(response.data.data.cart);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to load cart.'));
    }
  },

  async getCartCount(): Promise<number> {
    try {
      const response = await api.get('/account/cart/count');
      return Number(response.data.data.count ?? 0);
    } catch {
      return 0;
    }
  },

  async addItem(productId: string, quantity = 1): Promise<CartDto> {
    try {
      const response = await api.post('/account/cart/add', { productId, quantity });
      return normalizeCart(response.data.data.cart);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to add item to cart.'));
    }
  },

  async updateItem(productId: string, quantity: number): Promise<CartDto> {
    try {
      const response = await api.patch(`/account/cart/items/${productId}`, { quantity });
      return normalizeCart(response.data.data.cart);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to update cart.'));
    }
  },

  async removeItem(productId: string): Promise<CartDto> {
    try {
      const response = await api.delete(`/account/cart/items/${productId}`);
      return normalizeCart(response.data.data.cart);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to remove cart item.'));
    }
  },

  async clearCart(productIds?: string[]): Promise<CartDto> {
    try {
      const response = await api.delete('/account/cart', { data: productIds?.length ? { productIds } : undefined });
      return normalizeCart(response.data.data.cart);
    } catch (error: any) {
      throw new Error(getMessage(error, 'Unable to clear cart.'));
    }
  },
};
