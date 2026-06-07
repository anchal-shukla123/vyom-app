import { useLocalSearchParams } from 'expo-router';
import SquadDealDetailScreen from '@/screens/squadDeals/SquadDealDetailScreen';

export default function SquadDealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SquadDealDetailScreen id={String(id || '')} />;
}
