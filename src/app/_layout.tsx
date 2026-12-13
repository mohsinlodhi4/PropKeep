import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { ConfigErrorScreen } from '@/components/config-error-screen';
import { Screen } from '@/components/screen';
import { ErrorState, LoadingState } from '@/components/states';
import { routeAccess } from '@/features/auth/access';
import { useSession } from '@/features/auth/session-provider';
import { envResult } from '@/lib/env';
import { AppProviders } from '@/providers/app-providers';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash may already be hidden (e.g. fast refresh); nothing to recover.
});

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const { status, role } = useSession();

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync().catch(() => {});
  }, [status]);

  if (!envResult.ok) return <ConfigErrorScreen problems={envResult.problems} />;
  if (status === 'loading') return <LoadingState message="Starting PropKeep…" />;

  const access = routeAccess({ status, role });

  // Guards only choose which screens exist; data access is enforced by RLS on the server.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={access.auth}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={access.owner}>
        <Stack.Screen name="owner" />
      </Stack.Protected>
      <Stack.Protected guard={access.caretaker}>
        <Stack.Screen name="caretaker" />
      </Stack.Protected>
      <Stack.Protected guard={access.tenant}>
        <Stack.Screen name="tenant" />
      </Stack.Protected>
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

/** Catches render errors anywhere below the root layout. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <AppProviders>
      <Screen scroll={false}>
        <ErrorState error={error} title="PropKeep hit an unexpected error" onRetry={() => void retry()} />
      </Screen>
    </AppProviders>
  );
}
