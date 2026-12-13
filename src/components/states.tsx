import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text } from 'react-native-paper';

import { toAppError } from '@/lib/errors';
import { spacing } from '@/theme/theme';
import { useAppTheme } from '@/theme/use-app-theme';

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={message} testID="loading-state">
      <ActivityIndicator size="large" />
      <Text variant="bodyMedium">{message}</Text>
    </View>
  );
}

type EmptyStateProps = {
  title: string;
  message?: string;
  icon?: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ title, message, icon = 'inbox-outline', action }: EmptyStateProps) {
  const theme = useAppTheme();
  return (
    <View style={styles.center} testID="empty-state">
      <Icon source={icon} size={48} color={theme.colors.onSurfaceVariant} />
      <Text variant="titleMedium" style={styles.text}>
        {title}
      </Text>
      {message ? (
        <Text variant="bodyMedium" style={[styles.text, { color: theme.colors.onSurfaceVariant }]}>
          {message}
        </Text>
      ) : null}
      {action ? (
        <Button mode="contained" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}

type ErrorStateProps = {
  error: unknown;
  title?: string;
  onRetry?: () => void;
};

export function ErrorState({ error, title = 'Something went wrong', onRetry }: ErrorStateProps) {
  const theme = useAppTheme();
  const appError = toAppError(error);
  return (
    <View style={styles.center} accessibilityRole="alert" testID="error-state">
      <Icon source="alert-circle-outline" size={48} color={theme.colors.error} />
      <Text variant="titleMedium" style={styles.text}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={[styles.text, { color: theme.colors.onSurfaceVariant }]}>
        {appError.message}
      </Text>
      {onRetry ? (
        <Button mode="outlined" onPress={onRetry} icon="refresh">
          Try again
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  text: { textAlign: 'center' },
});
