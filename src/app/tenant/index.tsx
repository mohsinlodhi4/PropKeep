import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function TenantHomeScreen() {
  return (
    <Screen scroll={false} edges={['bottom']} testID="tenant-home">
      <EmptyState icon="home-outline" title="Tenant home" message="Your tenant features will appear here as they are released." />
    </Screen>
  );
}
