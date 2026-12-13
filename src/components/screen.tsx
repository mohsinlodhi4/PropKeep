import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { spacing } from '@/theme/theme';
import { useAppTheme } from '@/theme/use-app-theme';

type ScreenProps = {
  children: ReactNode;
  /** Wrap content in a ScrollView (default true). Use false for screens that render their own FlatList. */
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: ViewStyle;
  testID?: string;
};

export function Screen({ children, scroll = true, edges = ['top', 'bottom'], contentStyle, testID }: ScreenProps) {
  const theme = useAppTheme();
  const background = { backgroundColor: theme.colors.background };

  return (
    <SafeAreaView edges={edges} style={[styles.flex, background]} testID={testID}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.content, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
});
