/**
 * Navigation tests against the real src/app route tree. Env and session are mocked so the guards can be
 * exercised without a backend; the connection check is mocked to avoid network access.
 */
import { renderRouter, screen } from 'expo-router/testing-library';
import path from 'path';

import type { AccessState } from '@/features/auth/access';

const mockEnv = {
  envResult: { ok: true, env: { supabaseUrl: 'http://127.0.0.1:54321', supabasePublishableKey: 'sb_publishable_test' } } as
    | { ok: true; env: { supabaseUrl: string; supabasePublishableKey: string } }
    | { ok: false; problems: string[] },
};
jest.mock('@/lib/env', () => mockEnv);

let mockSession: AccessState = { status: 'signed_out', role: null };
jest.mock('@/features/auth/session-provider', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => ({ ...mockSession, session: null, restoreError: null }),
}));

jest.mock('@/features/system/connection-service', () => ({
  checkSupabaseConnection: jest.fn().mockResolvedValue({ reachable: true, checkedAt: new Date(0) }),
}));

// Resolve from __dirname (not the shell cwd): on Windows a cwd of "d:\" vs Jest's "D:\" loads React twice.
const APP_DIR = path.resolve(__dirname, '../../src/app');

beforeEach(() => {
  mockSession = { status: 'signed_out', role: null };
  mockEnv.envResult = {
    ok: true,
    env: { supabaseUrl: 'http://127.0.0.1:54321', supabasePublishableKey: 'sb_publishable_test' },
  };
});

describe('root navigation', () => {
  it('shows the welcome screen at / when signed out, with a live connection status', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen).toHavePathname('/');
    expect(screen.getByTestId('welcome-screen')).toBeOnTheScreen();
    expect(await screen.findByText('Connected to server')).toBeOnTheScreen();
  });

  it.each(['/owner', '/caretaker', '/tenant'])('does not render %s when signed out', async (url) => {
    await renderRouter(APP_DIR, { initialUrl: url });
    expect(screen.queryByTestId(`${url.slice(1)}-home`)).toBeNull();
  });

  it.each(['owner', 'caretaker', 'tenant'] as const)('renders the %s area for a signed-in %s', async (role) => {
    mockSession = { status: 'signed_in', role };
    await renderRouter(APP_DIR, { initialUrl: `/${role}` });
    expect(screen).toHavePathname(`/${role}`);
    expect(screen.getByTestId(`${role}-home`)).toBeOnTheScreen();
  });

  it('blocks an owner from the tenant area', async () => {
    mockSession = { status: 'signed_in', role: 'owner' };
    await renderRouter(APP_DIR, { initialUrl: '/tenant' });
    expect(screen.queryByTestId('tenant-home')).toBeNull();
  });

  it('shows not-found for unknown routes', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/does-not-exist' });
    expect(screen.getByTestId('not-found-screen')).toBeOnTheScreen();
  });

  it('shows the configuration screen instead of the app when env is invalid', async () => {
    mockEnv.envResult = { ok: false, problems: ['EXPO_PUBLIC_SUPABASE_URL is not set'] };
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen.getByTestId('config-error-screen')).toBeOnTheScreen();
    expect(screen.getByText(/EXPO_PUBLIC_SUPABASE_URL is not set/)).toBeOnTheScreen();
  });
});
