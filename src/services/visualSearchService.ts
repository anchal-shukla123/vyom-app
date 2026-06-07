import { Platform } from 'react-native';
import api from '@/services/api/axiosInstance';
import { Product } from '@/types/product.types';

const VISUAL_SEARCH_TIMEOUT_MS = 10000;

const getFileName = (imageUri: string) => {
  const cleanUri = imageUri.split('?')[0];
  const name = cleanUri.split('/').pop();
  return name && name.includes('.') ? name : 'visual-search.jpg';
};

const getMimeType = (imageUri: string) => {
  const extension = imageUri.split('?')[0].split('.').pop()?.toLowerCase();
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return 'image/jpeg';
};

const appendImageToFormData = async (formData: FormData, imageUri: string) => {
  const fileName = getFileName(imageUri);
  const mimeType = getMimeType(imageUri);

  if (Platform.OS === 'web') {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    formData.append('image', blob, fileName);
    return;
  }

  formData.append('image', {
    uri: imageUri,
    name: fileName,
    type: mimeType,
  } as unknown as Blob);
};

export const visualSearchService = {
  async searchByImage(imageUri: string, options?: { excludeProductId?: string | null }): Promise<{ products: Product[] }> {
    const formData = new FormData();
    await appendImageToFormData(formData, imageUri);

    try {
      const response = await api.post('/products/visual-search', formData, {
        timeout: VISUAL_SEARCH_TIMEOUT_MS,
        params: options?.excludeProductId ? { excludeProductId: options.excludeProductId } : undefined,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const products = Array.isArray(response.data?.data?.products)
        ? response.data.data.products
        : [];

      return {
        products: products
          .map((product: Product) => ({
            ...product,
            matchPercent: Math.min(Math.max(Number(product.matchPercent ?? 0), 0), 100),
          }))
          .sort((a: Product, b: Product) => Number(b.matchPercent ?? 0) - Number(a.matchPercent ?? 0)),
      };
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Visual search unavailable';
      throw new Error(message);
    }
  },
};
