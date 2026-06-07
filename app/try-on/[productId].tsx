import { useLocalSearchParams } from 'expo-router';
import TryOnScreen from '@/screens/products/TryOnScreen';

export default function TryOnRoute() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  return <TryOnScreen productId={productId} />;
}
