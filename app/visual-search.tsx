import { useLocalSearchParams } from 'expo-router';
import VisualSearchScreen from '@/screens/products/VisualSearchScreen';

export default function VisualSearchRoute() {
  const { excludeProductId, imageUri, title } = useLocalSearchParams<{ excludeProductId?: string; imageUri?: string; title?: string }>();
  return (
    <VisualSearchScreen
      initialImageUri={typeof imageUri === 'string' ? imageUri : null}
      excludeProductId={typeof excludeProductId === 'string' ? excludeProductId : null}
      title={typeof title === 'string' ? title : undefined}
    />
  );
}
