import { StyleSheet, View } from 'react-native';
import { Card, Icon, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useConnectionStatus } from '@/features/system/use-connection-status';
import { toAppError } from '@/lib/errors';
import { spacing } from '@/theme/theme';
import { useAppTheme } from '@/theme/use-app-theme';

export default function WelcomeScreen() {
  const theme = useAppTheme();
  return (
    <Screen testID="welcome-screen">
      <View style={styles.hero}>
        <Icon source="home-city-outline" size={64} color={theme.colors.primary} />
        <Text variant="headlineMedium">PropKeep</Text>
        <Text variant="bodyLarge" style={[styles.center, { color: theme.colors.onSurfaceVariant }]}>
          Your property, under your control. Wherever you are.
        </Text>
      </View>
      <ConnectionCard />
      <Text variant="bodySmall" style={[styles.center, { color: theme.colors.onSurfaceVariant }]}>
        Account sign-in is not available in this build yet.
      </Text>
    </Screen>
  );
}

function ConnectionCard() {
  const theme = useAppTheme();
  const connection = useConnectionStatus();

  let icon = 'progress-clock';
  let color = theme.colors.onSurfaceVariant;
  let label = 'Checking connection to server…';
  if (connection.isSuccess) {
    icon = 'check-circle-outline';
    color = theme.colors.success;
    label = 'Connected to server';
  } else if (connection.isError) {
    icon = 'alert-circle-outline';
    color = theme.colors.error;
    label = toAppError(connection.error).message;
  }

  return (
    <Card mode="outlined" testID="connection-card" onPress={() => void connection.refetch()}>
      <Card.Title
        title="Server connection"
        subtitle={label}
        subtitleNumberOfLines={3}
        left={() => <Icon source={icon} size={28} color={color} />}
      />
      {connection.isError ? (
        <Card.Content>
          <Text variant="bodySmall">Tap to retry.</Text>
        </Card.Content>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xl },
  center: { textAlign: 'center' },
});
