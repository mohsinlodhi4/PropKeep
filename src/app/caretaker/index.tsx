import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function CaretakerHomeScreen() {
  return (
    <Screen scroll={false} edges={['bottom']} testID="caretaker-home">
      <EmptyState icon="home-outline" title="Caretaker home" message="Your caretaker features will appear here as they are released." />
    </Screen>
  );
}
