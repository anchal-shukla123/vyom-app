import { useLocalSearchParams } from 'expo-router';
import OrderConfirmedScreen from '@/screens/checkout/OrderConfirmedScreen';

export default function OrderConfirmedRoute() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  return <OrderConfirmedScreen orderId={String(orderId ?? '')} />;
}
