-- Authorization matrix for the Phase 2 tables (testing-strategy §3).
-- Each block impersonates one user the way PostgREST does:
--   set local role authenticated + request.jwt.claims.sub = <user id>
-- Everything runs in a transaction and is rolled back.
-- Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(41);

-- ===========================================================================
-- Fixture (synthetic; ids differ from seed.sql so both can coexist)
--   Org A: owner OA, caretaker CA, tenants TA1 + TA2
--   Org B: owner OB, tenant TB
--   U: signed-in user with no organization
-- ===========================================================================
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('1a000000-0000-4000-8000-000000000001', 'oa@rls.test',  'authenticated', 'authenticated', '{"full_name":"Owner A"}'),
  ('1a000000-0000-4000-8000-000000000002', 'ca@rls.test',  'authenticated', 'authenticated', '{"full_name":"Caretaker A"}'),
  ('1a000000-0000-4000-8000-000000000003', 'ta1@rls.test', 'authenticated', 'authenticated', '{"full_name":"Tenant A1"}'),
  ('1a000000-0000-4000-8000-000000000004', 'ta2@rls.test', 'authenticated', 'authenticated', '{"full_name":"Tenant A2"}'),
  ('1b000000-0000-4000-8000-000000000001', 'ob@rls.test',  'authenticated', 'authenticated', '{"full_name":"Owner B"}'),
  ('1b000000-0000-4000-8000-000000000002', 'tb@rls.test',  'authenticated', 'authenticated', '{"full_name":"Tenant B"}'),
  ('1c000000-0000-4000-8000-000000000001', 'u@rls.test',   'authenticated', 'authenticated', '{"full_name":"Unaffiliated"}');

insert into public.organizations (id, name, base_currency, timezone, created_by) values
  ('1aaaaaaa-0000-4000-8000-000000000000', 'RLS Org A', 'PKR', 'Asia/Karachi',  '1a000000-0000-4000-8000-000000000001'),
  ('1bbbbbbb-0000-4000-8000-000000000000', 'RLS Org B', 'GBP', 'Europe/London', '1b000000-0000-4000-8000-000000000001');

insert into public.organization_members (organization_id, user_id, role) values
  ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000001', 'owner'),
  ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000002', 'caretaker'),
  ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000003', 'tenant'),
  ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000004', 'tenant'),
  ('1bbbbbbb-0000-4000-8000-000000000000', '1b000000-0000-4000-8000-000000000001', 'owner'),
  ('1bbbbbbb-0000-4000-8000-000000000000', '1b000000-0000-4000-8000-000000000002', 'tenant');

insert into public.activity_log (organization_id, actor_id, action, entity_type, summary) values
  ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000001', 'test.a', 'organization', 'Org A event'),
  ('1bbbbbbb-0000-4000-8000-000000000000', '1b000000-0000-4000-8000-000000000001', 'test.b', 'organization', 'Org B event');

insert into public.invitations (organization_id, role, code_hash, expires_at) values
  ('1aaaaaaa-0000-4000-8000-000000000000', 'tenant', 'rls-test-hash-a', now() + interval '7 days'),
  ('1bbbbbbb-0000-4000-8000-000000000000', 'tenant', 'rls-test-hash-b', now() + interval '7 days');

select is(
  (select count(*)::int from public.profiles where id::text like '1_000000-%'),
  7,
  'fixture: sign-up trigger created a profile for each user'
);

-- ===========================================================================
-- Owner A
-- ===========================================================================
set local role authenticated;
set local request.jwt.claims to '{"sub":"1a000000-0000-4000-8000-000000000001","role":"authenticated"}';

select set_eq(
  $$ select id from public.organizations where name like 'RLS Org%' $$,
  $$ values ('1aaaaaaa-0000-4000-8000-000000000000'::uuid) $$,
  'owner A sees only org A'
);

select is(
  (select count(*)::int from public.organization_members where organization_id = '1aaaaaaa-0000-4000-8000-000000000000'),
  4,
  'owner A sees all 4 memberships of org A'
);

select is_empty(
  $$ select 1 from public.organization_members where organization_id = '1bbbbbbb-0000-4000-8000-000000000000' $$,
  'owner A sees no memberships of org B'
);

select set_eq(
  $$ select summary from public.activity_log where action like 'test.%' $$,
  $$ values ('Org A event') $$,
  'owner A reads only org A activity log'
);

select set_eq(
  $$ select code_hash from public.invitations where code_hash like 'rls-test-hash-%' $$,
  $$ values ('rls-test-hash-a') $$,
  'owner A reads only org A invitations'
);

select results_eq(
  $$ update public.organizations set name = 'RLS Org A renamed'
     where id = '1aaaaaaa-0000-4000-8000-000000000000' returning name $$,
  $$ values ('RLS Org A renamed') $$,
  'owner A can rename org A'
);

select is_empty(
  $$ update public.organizations set name = 'Hijacked'
     where id = '1bbbbbbb-0000-4000-8000-000000000000' returning id $$,
  'owner A cannot update org B (no row matched)'
);

select throws_ok(
  $$ update public.organizations set created_by = '1b000000-0000-4000-8000-000000000001'
     where id = '1aaaaaaa-0000-4000-8000-000000000000' $$,
  '42501', null,
  'owner A cannot change created_by (column not updatable)'
);

select throws_ok(
  $$ delete from public.organizations where id = '1aaaaaaa-0000-4000-8000-000000000000' $$,
  '42501', null,
  'owner A cannot delete an organization directly'
);

select throws_ok(
  $$ insert into public.organization_members (organization_id, user_id, role)
     values ('1aaaaaaa-0000-4000-8000-000000000000', '1c000000-0000-4000-8000-000000000001', 'caretaker') $$,
  '42501', null,
  'owner A cannot add members directly (invitations only)'
);

-- ===========================================================================
-- Caretaker A
-- ===========================================================================
set local request.jwt.claims to '{"sub":"1a000000-0000-4000-8000-000000000002","role":"authenticated"}';

select set_eq(
  $$ select id from public.organizations where name like 'RLS Org%' $$,
  $$ values ('1aaaaaaa-0000-4000-8000-000000000000'::uuid) $$,
  'caretaker A sees only org A'
);

select is(
  (select count(*)::int from public.organization_members),
  1,
  'caretaker A sees only their own membership row'
);

select is(
  (select count(*)::int from public.profiles where id::text like '1a000000-%'),
  4,
  'caretaker A sees the profiles of all org A members'
);

select is_empty(
  $$ select 1 from public.activity_log where action like 'test.%' $$,
  'caretaker A cannot read the activity log (owners only in Phase 2)'
);

select is_empty(
  $$ select 1 from public.invitations where code_hash like 'rls-test-hash-%' $$,
  'caretaker A cannot read invitations'
);

select is_empty(
  $$ update public.organizations set name = 'Caretaker rename'
     where id = '1aaaaaaa-0000-4000-8000-000000000000' returning id $$,
  'caretaker A cannot update org A'
);

-- ===========================================================================
-- Tenant A1
-- ===========================================================================
set local request.jwt.claims to '{"sub":"1a000000-0000-4000-8000-000000000003","role":"authenticated"}';

select set_eq(
  $$ select id from public.profiles where id::text like '1_000000-%' $$,
  $$ values ('1a000000-0000-4000-8000-000000000001'::uuid),
            ('1a000000-0000-4000-8000-000000000002'::uuid),
            ('1a000000-0000-4000-8000-000000000003'::uuid) $$,
  'tenant A1 sees self, owner and caretaker - not the other tenant (S6)'
);

select is_empty(
  $$ update public.profiles set full_name = 'Changed by A1'
     where id = '1a000000-0000-4000-8000-000000000004' returning id $$,
  'tenant A1 cannot update tenant A2''s profile'
);

select results_eq(
  $$ update public.profiles set full_name = 'Tenant A1 (renamed)'
     where id = '1a000000-0000-4000-8000-000000000003' returning full_name $$,
  $$ values ('Tenant A1 (renamed)') $$,
  'tenant A1 can update their own profile'
);

select throws_ok(
  $$ update public.organization_members set role = 'owner'
     where user_id = '1a000000-0000-4000-8000-000000000003' $$,
  '42501', null,
  'tenant A1 cannot promote themselves to owner (S3)'
);

select throws_ok(
  $$ insert into public.organization_members (organization_id, user_id, role)
     values ('1aaaaaaa-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000003', 'owner') $$,
  '42501', null,
  'tenant A1 cannot insert an owner membership for themselves'
);

select throws_ok(
  $$ insert into public.organization_members (organization_id, user_id, role)
     values ('1bbbbbbb-0000-4000-8000-000000000000', '1a000000-0000-4000-8000-000000000003', 'tenant') $$,
  '42501', null,
  'tenant A1 cannot join org B by inserting a membership'
);

select throws_ok(
  $$ insert into public.activity_log (organization_id, action, entity_type, summary)
     values ('1aaaaaaa-0000-4000-8000-000000000000', 'forged', 'organization', 'Forged entry') $$,
  '42501', null,
  'tenant A1 cannot write to the activity log'
);

-- ===========================================================================
-- Owner B (other organization)
-- ===========================================================================
set local request.jwt.claims to '{"sub":"1b000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is_empty(
  $$ select 1 from public.organizations where id = '1aaaaaaa-0000-4000-8000-000000000000' $$,
  'owner B cannot see org A'
);

select is_empty(
  $$ select 1 from public.profiles where id::text like '1a000000-%' $$,
  'owner B cannot see any org A profile'
);

select is_empty(
  $$ select 1 from public.activity_log where organization_id = '1aaaaaaa-0000-4000-8000-000000000000' $$,
  'owner B cannot read org A activity log'
);

select isnt(
  public.create_organization('RLS Org B Two', 'usd', 'UTC'),
  null,
  'owner B can create a second organization'
);

select set_eq(
  $$ select organization_name, role::text from public.get_my_memberships() $$,
  $$ values ('RLS Org B', 'owner'), ('RLS Org B Two', 'owner') $$,
  'create_organization made owner B the owner; get_my_memberships lists both orgs'
);

select is(
  (select count(*)::int from public.activity_log
   where action = 'organization.created' and summary = 'Created organization "RLS Org B Two"'),
  1,
  'create_organization wrote an activity log entry'
);

select throws_ok(
  $$ select public.create_organization('Bad Currency Org', 'XYZ', 'UTC') $$,
  'P0001', 'Unsupported currency.',
  'create_organization rejects an unknown currency'
);

select throws_ok(
  $$ select public.create_organization(' x ', 'PKR', 'UTC') $$,
  'P0001', 'Organization name must be between 2 and 120 characters.',
  'create_organization rejects a too-short name'
);

-- ===========================================================================
-- Unaffiliated user
-- ===========================================================================
set local request.jwt.claims to '{"sub":"1c000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is_empty(
  $$ select 1 from public.organizations where name like 'RLS Org%' $$,
  'unaffiliated user sees no organizations'
);

select set_eq(
  $$ select id from public.profiles where id::text like '1_000000-%' $$,
  $$ values ('1c000000-0000-4000-8000-000000000001'::uuid) $$,
  'unaffiliated user sees only their own profile'
);

select is_empty(
  $$ select * from public.get_my_memberships() $$,
  'unaffiliated user has no memberships'
);

-- Signed-in role but no user id in the token
set local request.jwt.claims to '{"role":"authenticated"}';

select throws_ok(
  $$ select public.create_organization('No User Org', 'PKR', 'UTC') $$,
  '42501', null,
  'create_organization requires a user id'
);

-- ===========================================================================
-- Anonymous (no session)
-- ===========================================================================
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select throws_ok(
  $$ select 1 from public.organizations $$,
  '42501', null,
  'anon cannot read organizations'
);

select throws_ok(
  $$ select 1 from public.profiles $$,
  '42501', null,
  'anon cannot read profiles'
);

select throws_ok(
  $$ select 1 from public.currencies $$,
  '42501', null,
  'anon cannot read currencies'
);

select throws_ok(
  $$ select public.create_organization('Anon Org', 'PKR', 'UTC') $$,
  '42501', null,
  'anon cannot call create_organization'
);

select throws_ok(
  $$ select * from public.get_my_memberships() $$,
  '42501', null,
  'anon cannot call get_my_memberships'
);

reset role;

select * from finish();
rollback;
