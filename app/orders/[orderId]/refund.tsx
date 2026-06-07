import { useLocalSearchParams } from 'expo-router';
import RequestRefundScreen from '@/screens/refunds/RequestRefundScreen';

export default function OrderRefundRoute() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  return <RequestRefundScreen orderId={orderId ?? ''} />;
}
