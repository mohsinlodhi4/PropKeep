import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function OwnerHomeScreen() {
  return (
    <Screen scroll={false} edges={['bottom']} testID="owner-home">
      <EmptyState icon="home-outline" title="Owner home" message="Your owner features will appear here as they are released." />
    </Screen>
  );
}
