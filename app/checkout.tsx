import { useLocalSearchParams } from 'expo-router';
import CheckoutScreen from '@/screens/checkout/CheckoutScreen';

export default function CheckoutRoute() {
  const { productId, quantity, items } = useLocalSearchParams<{
    productId?: string;
    quantity?: string;
    items?: string;
  }>();

  const parsedItems = (() => {
    if (!items) return undefined;
    try {
      const value = JSON.parse(String(items));
      if (!Array.isArray(value)) return undefined;
      return value
        .map((item) => ({
          productId: String(item?.productId ?? ''),
          quantity: Math.max(Number(item?.quantity ?? 1) || 1, 1),
        }))
        .filter((item) => item.productId);
    } catch {
      return undefined;
    }
  })();

  return (
    <CheckoutScreen
      productId={String(productId ?? '')}
      initialQuantity={Number(quantity ?? 1)}
      initialItems={parsedItems}
    />
  );
}
