/**
 * Client-side navigation access. This ONLY decides which screens to show — it is not authorization.
 * Every data request is authorized by PostgreSQL RLS using the user's JWT (ADR-004).
 */
export const APP_ROLES = ['owner', 'caretaker', 'tenant'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type SessionStatus = 'loading' | 'signed_out' | 'signed_in';

export type AccessState = {
  status: SessionStatus;
  /** Role in the active organization; null until resolved from trusted DB records (Phase 2). */
  role: AppRole | null;
};

export type RouteAccess = {
  auth: boolean;
  owner: boolean;
  caretaker: boolean;
  tenant: boolean;
};

export function routeAccess({ status, role }: AccessState): RouteAccess {
  const signedInWithRole = status === 'signed_in' && role !== null;
  return {
    auth: !signedInWithRole,
    owner: signedInWithRole && role === 'owner',
    caretaker: signedInWithRole && role === 'caretaker',
    tenant: signedInWithRole && role === 'tenant',
  };
}

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (APP_ROLES as readonly string[]).includes(value);
}
