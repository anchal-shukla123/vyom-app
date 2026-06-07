import { queryClient } from '@/lib/queryClient';

export const invalidateProducts = (productId?: string) => {
  queryClient.invalidateQueries({ queryKey: ['products'] });
  queryClient.invalidateQueries({ queryKey: ['products', 'featured'] });
  queryClient.invalidateQueries({ queryKey: ['products', 'for-you'] });
  if (productId) queryClient.invalidateQueries({ queryKey: ['product', productId] });
};

export const invalidateOrders = () => {
  queryClient.invalidateQueries({ queryKey: ['orders'] });
};

export const invalidateCart = () => {
  queryClient.invalidateQueries({ queryKey: ['cart'] });
  queryClient.invalidateQueries({ queryKey: ['cart-count'] });
};

export const invalidateWishlist = () => {
  queryClient.invalidateQueries({ queryKey: ['wishlist'] });
};

export const invalidateProfile = () => {
  queryClient.invalidateQueries({ queryKey: ['profile'] });
  queryClient.invalidateQueries({ queryKey: ['account-dashboard'] });
};
