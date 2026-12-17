-- =============================================================================
-- PropKeep — local development seed data (SYNTHETIC ONLY)
--
-- Loaded automatically by `npx supabase db reset` after all migrations.
-- Never run against a hosted project with real users.
--
-- Every person, email and organization here is invented. Emails use the
-- reserved `.test` domain, which can never receive real mail.
--
-- Users are created WITHOUT a usable password (empty hash -> sign-in fails).
-- `npm run db:seed` (scripts/seed-dev-passwords.mjs) then sets a local-only
-- password from SEED_DEMO_PASSWORD in the git-ignored .env.seed.local, so no
-- password is ever committed.
--
-- Fixture (same shape as the authorization test matrix, testing-strategy §3):
--
--   Org A  "Greenfield Rentals (Demo)"  PKR  Asia/Karachi
--     owner.a@propkeep.test        Owner      Ayesha Owner (demo)
--     caretaker.a@propkeep.test    Caretaker  Bilal Caretaker (demo)
--     tenant.a1@propkeep.test      Tenant     Chloe Tenant (demo)
--     tenant.a2@propkeep.test      Tenant     Daniyal Tenant (demo)
--   Org B  "Harbour View Homes (Demo)"  GBP  Europe/London
--     owner.b@propkeep.test        Owner      Edward Owner (demo)
--     tenant.b1@propkeep.test      Tenant     Fatima Tenant (demo)
--   No organization
--     unaffiliated@propkeep.test   —          Grace Newcomer (demo)
--
-- Fixed UUIDs make the data easy to recognise in Studio and in tests:
--   a…  = Org A people   b…  = Org B people   c…  = no org
--   aaaaaaaa-… = Org A   bbbbbbbb-… = Org B
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Auth users (the on_auth_user_created trigger creates their profiles)
-- -----------------------------------------------------------------------------
with demo_users (id, email, full_name) as (
  values
    ('a0000000-0000-4000-8000-000000000001'::uuid, 'owner.a@propkeep.test',      'Ayesha Owner (demo)'),
    ('a0000000-0000-4000-8000-000000000002'::uuid, 'caretaker.a@propkeep.test',  'Bilal Caretaker (demo)'),
    ('a0000000-0000-4000-8000-000000000003'::uuid, 'tenant.a1@propkeep.test',    'Chloe Tenant (demo)'),
    ('a0000000-0000-4000-8000-000000000004'::uuid, 'tenant.a2@propkeep.test',    'Daniyal Tenant (demo)'),
    ('b0000000-0000-4000-8000-000000000001'::uuid, 'owner.b@propkeep.test',      'Edward Owner (demo)'),
    ('b0000000-0000-4000-8000-000000000002'::uuid, 'tenant.b1@propkeep.test',    'Fatima Tenant (demo)'),
    ('c0000000-0000-4000-8000-000000000001'::uuid, 'unaffiliated@propkeep.test', 'Grace Newcomer (demo)')
),
inserted as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    -- The auth server reads these as strings: empty, not NULL.
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
    '',  -- no usable password until `npm run db:seed`
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('full_name', full_name),
    now(), now(),
    '', '', '', '', '', '', '', ''
  from demo_users
  returning id, email
)
-- Email/password sign-in also needs an identity row per user.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select
  id::text, id,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  'email', now(), now()
from inserted;

-- -----------------------------------------------------------------------------
-- Organizations
-- -----------------------------------------------------------------------------
insert into public.organizations (id, name, base_currency, timezone, repair_approval_threshold_minor, created_by)
values
  -- Repairs above PKR 25,000.00 need owner approval.
  ('aaaaaaaa-0000-4000-8000-000000000000', 'Greenfield Rentals (Demo)', 'PKR', 'Asia/Karachi',  2500000,
   'a0000000-0000-4000-8000-000000000001'),
  -- Repairs above GBP 250.00 need owner approval.
  ('bbbbbbbb-0000-4000-8000-000000000000', 'Harbour View Homes (Demo)', 'GBP', 'Europe/London',   25000,
   'b0000000-0000-4000-8000-000000000001');

-- -----------------------------------------------------------------------------
-- Memberships
-- -----------------------------------------------------------------------------
insert into public.organization_members (organization_id, user_id, role)
values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000001', 'owner'),
  ('aaaaaaaa-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000002', 'caretaker'),
  ('aaaaaaaa-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000003', 'tenant'),
  ('aaaaaaaa-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000004', 'tenant'),
  ('bbbbbbbb-0000-4000-8000-000000000000', 'b0000000-0000-4000-8000-000000000001', 'owner'),
  ('bbbbbbbb-0000-4000-8000-000000000000', 'b0000000-0000-4000-8000-000000000002', 'tenant');

-- -----------------------------------------------------------------------------
-- Activity log (what create_organization() would have written)
-- -----------------------------------------------------------------------------
insert into public.activity_log (organization_id, actor_id, action, entity_type, entity_id, summary)
values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000001',
   'organization.created', 'organization', 'aaaaaaaa-0000-4000-8000-000000000000',
   'Created organization "Greenfield Rentals (Demo)"'),
  ('bbbbbbbb-0000-4000-8000-000000000000', 'b0000000-0000-4000-8000-000000000001',
   'organization.created', 'organization', 'bbbbbbbb-0000-4000-8000-000000000000',
   'Created organization "Harbour View Homes (Demo)"');
