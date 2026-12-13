import { isAppRole, routeAccess } from '@/features/auth/access';

describe('routeAccess', () => {
  it('only exposes auth screens when signed out', () => {
    expect(routeAccess({ status: 'signed_out', role: null })).toEqual({
      auth: true,
      owner: false,
      caretaker: false,
      tenant: false,
    });
  });

  it('ignores a role value while signed out', () => {
    expect(routeAccess({ status: 'signed_out', role: 'owner' }).owner).toBe(false);
  });

  it('keeps a signed-in user without a resolved role in the auth area', () => {
    expect(routeAccess({ status: 'signed_in', role: null })).toEqual({
      auth: true,
      owner: false,
      caretaker: false,
      tenant: false,
    });
  });

  it.each(['owner', 'caretaker', 'tenant'] as const)('exposes exactly one area for %s', (role) => {
    const access = routeAccess({ status: 'signed_in', role });
    expect(access.auth).toBe(false);
    expect(Object.entries(access).filter(([, allowed]) => allowed).map(([area]) => area)).toEqual([role]);
  });
});

describe('isAppRole', () => {
  it('validates role strings', () => {
    expect(isAppRole('owner')).toBe(true);
    expect(isAppRole('admin')).toBe(false);
    expect(isAppRole(undefined)).toBe(false);
  });
});
