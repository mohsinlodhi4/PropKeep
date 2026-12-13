import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider } from '@/features/auth/session-provider';
import { createQueryClient } from '@/lib/query-client';
import { darkTheme, lightTheme, navigationDarkTheme, navigationLightTheme } from '@/theme/theme';

type AppProvidersProps = {
  children: ReactNode;
  /** Injectable for tests. */
  queryClient?: QueryClient;
};

export function AppProviders({ children, queryClient }: AppProvidersProps) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  const dark = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <PaperProvider theme={dark ? darkTheme : lightTheme}>
        <ThemeProvider value={dark ? navigationDarkTheme : navigationLightTheme}>
          <QueryClientProvider client={client}>
            <SessionProvider>{children}</SessionProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
