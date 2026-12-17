/**
 * Phase 2 authorization through the public API (PostgREST + Auth), the same path the app uses.
 * Complements the pgTAP matrix in supabase/tests/database/.
 * Requires: Docker + `npx supabase start`. Run with: npm run test:integration
 */
import { AppError, toAppError } from '@/lib/errors';

import {
  admin,
  anonClient,
  cleanup,
  createSignedInUser,
  randomPassword,
  trackUser,
  uniqueEmail,
  type TestUser,
} from './helpers';

let ownerA: TestUser;
let tenantA: TestUser;
let ownerB: TestUser;
let orgAId: string;

beforeAll(async () => {
  ownerA = await createSignedInUser('owner-a', 'Owner A (int test)');
  tenantA = await createSignedInUser('tenant-a', 'Tenant A (int test)');
  ownerB = await createSignedInUser('owner-b', 'Owner B (int test)');

  const { data, error } = await ownerA.client.rpc('create_organization', {
    p_name: 'Integration Org A',
    p_base_currency: 'PKR',
    p_timezone: 'Asia/Karachi',
  });
  if (error || !data) throw error ?? new Error('create_organization returned no id');
  orgAId = data;

  // Invitations arrive in Phase 4; until then the fixture adds the tenant directly.
  const { error: memberError } = await admin
    .from('organization_members')
    .insert({ organization_id: orgAId, user_id: tenantA.id, role: 'tenant' });
  if (memberError) throw memberError;
});

afterAll(async () => {
  await cleanup();
});

describe('registration', () => {
  it('signUp creates a session and a profile with the given full name', async () => {
    const client = anonClient();
    const { data, error } = await client.auth.signUp({
      email: uniqueEmail('signup'),
      password: randomPassword(),
      options: { data: { full_name: 'New Person (int test)' } },
    });
    expect(error).toBeNull();
    expect(data.user).not.toBeNull();
    trackUser(data.user!.id);
    // Local config has email confirmation off, so a session is returned immediately.
    expect(data.session).not.toBeNull();

    const profile = await client.from('profiles').select('full_name').eq('id', data.user!.id).single();
    expect(profile.error).toBeNull();
    expect(profile.data?.full_name).toBe('New Person (int test)');
  });
});

describe('organizations', () => {
  it('the creator becomes owner and sees it in get_my_memberships', async () => {
    const { data, error } = await ownerA.client.rpc('get_my_memberships');
    expect(error).toBeNull();
    expect(data).toEqual([
      expect.objectContaining({
        organization_id: orgAId,
        organization_name: 'Integration Org A',
        role: 'owner',
        base_currency: 'PKR',
        timezone: 'Asia/Karachi',
      }),
    ]);
  });

  it('a validation error from create_organization reaches the app as a readable AppError', async () => {
    const { error } = await ownerA.client.rpc('create_organization', {
      p_name: 'Bad Currency Org',
      p_base_currency: 'XYZ',
    });
    expect(error).not.toBeNull();
    const appError = toAppError(error);
    expect(appError).toBeInstanceOf(AppError);
    expect(appError.code).toBe('validation');
    expect(appError.message).toBe('Unsupported currency.');
  });

  it('a tenant sees their membership as tenant', async () => {
    const { data, error } = await tenantA.client.rpc('get_my_memberships');
    expect(error).toBeNull();
    expect(data?.map((m) => m.role)).toEqual(['tenant']);
  });
});

describe('organization isolation', () => {
  it('an owner of another org cannot read org A, its members or its activity log', async () => {
    const orgs = await ownerB.client.from('organizations').select('id').eq('id', orgAId);
    const members = await ownerB.client.from('organization_members').select('user_id').eq('organization_id', orgAId);
    const log = await ownerB.client.from('activity_log').select('id').eq('organization_id', orgAId);
    expect([orgs.error, members.error, log.error]).toEqual([null, null, null]);
    expect(orgs.data).toEqual([]);
    expect(members.data).toEqual([]);
    expect(log.data).toEqual([]);
  });

  it('an owner of another org cannot rename org A', async () => {
    const { data, error } = await ownerB.client
      .from('organizations')
      .update({ name: 'Hijacked' })
      .eq('id', orgAId)
      .select('id');
    expect(error).toBeNull();
    expect(data).toEqual([]);

    const check = await admin.from('organizations').select('name').eq('id', orgAId).single();
    expect(check.data?.name).toBe('Integration Org A');
  });

  it('the owner can rename their own org', async () => {
    const { data, error } = await ownerA.client
      .from('organizations')
      .update({ name: 'Integration Org A' })
      .eq('id', orgAId)
      .select('name');
    expect(error).toBeNull();
    expect(data).toEqual([{ name: 'Integration Org A' }]);
  });

  it('a tenant cannot see another member profile unless they are owner/caretaker', async () => {
    const { data, error } = await tenantA.client.from('profiles').select('id');
    expect(error).toBeNull();
    expect(data?.map((p) => p.id).sort()).toEqual([ownerA.id, tenantA.id].sort());
  });
});

describe('self-escalation', () => {
  it('a tenant cannot promote themselves to owner', async () => {
    const { error } = await tenantA.client
      .from('organization_members')
      .update({ role: 'owner' })
      .eq('user_id', tenantA.id);
    expect(error?.code).toBe('42501');
    expect(toAppError(error).code).toBe('forbidden');
  });

  it('a user cannot add themselves to another organization', async () => {
    const { error } = await ownerB.client
      .from('organization_members')
      .insert({ organization_id: orgAId, user_id: ownerB.id, role: 'owner' });
    expect(error?.code).toBe('42501');
  });

  it('a user cannot forge activity log entries', async () => {
    const { error } = await ownerA.client.from('activity_log').insert({
      organization_id: orgAId,
      action: 'forged',
      entity_type: 'organization',
      summary: 'Forged entry',
    });
    expect(error?.code).toBe('42501');
  });
});

describe('anonymous access', () => {
  it('cannot read any table', async () => {
    const client = anonClient();
    for (const table of ['organizations', 'profiles', 'organization_members', 'currencies', 'activity_log'] as const) {
      const { error } = await client.from(table).select('*').limit(1);
      expect({ table, code: error?.code }).toEqual({ table, code: '42501' });
    }
  });

  it('cannot call the RPCs', async () => {
    const client = anonClient();
    const create = await client.rpc('create_organization', { p_name: 'Anon Org', p_base_currency: 'PKR' });
    const memberships = await client.rpc('get_my_memberships');
    expect(create.error?.code).toBe('42501');
    expect(memberships.error?.code).toBe('42501');
  });
});
