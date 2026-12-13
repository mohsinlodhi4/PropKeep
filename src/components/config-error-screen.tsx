import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { spacing } from '@/theme/theme';
import { useAppTheme } from '@/theme/use-app-theme';

/** Shown instead of the app when required public configuration is missing or unsafe. */
export function ConfigErrorScreen({ problems }: { problems: string[] }) {
  const theme = useAppTheme();
  return (
    <Screen testID="config-error-screen">
      <View style={styles.header}>
        <Icon source="cog-off-outline" size={48} color={theme.colors.error} />
        <Text variant="headlineSmall">Configuration required</Text>
        <Text variant="bodyMedium" style={styles.center}>
          PropKeep cannot connect to its backend because the build configuration is incomplete.
        </Text>
      </View>
      {problems.map((problem) => (
        <Text key={problem} variant="bodyMedium" style={{ color: theme.colors.error }}>
          • {problem}
        </Text>
      ))}
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        Developers: copy .env.example to .env.local, fill in the Supabase URL and publishable key, then restart the
        bundler.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl },
  center: { textAlign: 'center' },
});
