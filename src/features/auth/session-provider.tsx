import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { AccessState, AppRole } from '@/features/auth/access';
import { getCurrentSession, onSessionChange } from '@/features/auth/auth-service';
import { registerAuthAutoRefresh } from '@/lib/supabase';

type SessionContextValue = AccessState & {
  session: Session | null;
  /** Set when restoring the stored session failed (e.g. corrupted storage); user is treated as signed out. */
  restoreError: unknown;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AccessState['status']>('loading');
  const [restoreError, setRestoreError] = useState<unknown>(null);
  // Role resolution from organization_members is implemented in Phase 2.
  const role: AppRole | null = null;

  useEffect(() => {
    let active = true;
    getCurrentSession()
      .then((restored) => {
        if (!active) return;
        setSession(restored);
        setStatus(restored ? 'signed_in' : 'signed_out');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRestoreError(error);
        setStatus('signed_out');
      });

    const unsubscribe = onSessionChange((next) => {
      setSession(next);
      setStatus(next ? 'signed_in' : 'signed_out');
    });
    const unregisterRefresh = registerAuthAutoRefresh();
    return () => {
      active = false;
      unsubscribe();
      unregisterRefresh();
    };
  }, []);

  const value = useMemo(() => ({ session, status, role, restoreError }), [session, status, role, restoreError]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}
