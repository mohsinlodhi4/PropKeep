import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function NotFoundScreen() {
  return (
    <Screen scroll={false} testID="not-found-screen">
      <EmptyState
        icon="map-marker-question-outline"
        title="Page not found"
        message="This screen does not exist or you do not have access to it."
        action={{ label: 'Go to home', onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}
