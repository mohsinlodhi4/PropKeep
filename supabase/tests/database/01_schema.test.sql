-- Schema-level guarantees that must hold for every table and function,
-- now and in every future migration (testing-strategy §3, risks S1/S5).
-- Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

-- ---------------------------------------------------------------------------
-- Tables exist
-- ---------------------------------------------------------------------------
select tables_are(
  'public',
  array['currencies', 'profiles', 'organizations', 'organization_members', 'invitations', 'activity_log'],
  'public schema contains exactly the expected tables'
);

-- ---------------------------------------------------------------------------
-- S1: every table in public has Row Level Security enabled
-- ---------------------------------------------------------------------------
select is_empty(
  $$ select c.relname::text
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'every public table has RLS enabled'
);

-- ---------------------------------------------------------------------------
-- anon has no privileges on any public table
-- ---------------------------------------------------------------------------
select is_empty(
  $$ select c.relname::text
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p')
       and (has_table_privilege('anon', c.oid, 'SELECT')
         or has_table_privilege('anon', c.oid, 'INSERT')
         or has_table_privilege('anon', c.oid, 'UPDATE')
         or has_table_privilege('anon', c.oid, 'DELETE')) $$,
  'anon has no table privileges in public'
);

-- ---------------------------------------------------------------------------
-- S3: signed-in users cannot write memberships, invitations or the log directly
-- ---------------------------------------------------------------------------
select is_empty(
  $$ select c.relname::text || ':' || p.priv
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     cross join (values ('INSERT'), ('UPDATE'), ('DELETE')) as p(priv)
     where n.nspname = 'public'
       and c.relname in ('organization_members', 'invitations', 'activity_log', 'currencies')
       and has_table_privilege('authenticated', c.oid, p.priv) $$,
  'authenticated cannot INSERT/UPDATE/DELETE organization_members, invitations, activity_log, currencies'
);

select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'INSERT')
  and not has_table_privilege('authenticated', 'public.profiles', 'DELETE')
  and not has_table_privilege('authenticated', 'public.organizations', 'INSERT')
  and not has_table_privilege('authenticated', 'public.organizations', 'DELETE'),
  'authenticated cannot INSERT/DELETE profiles or organizations directly'
);

select ok(
  not has_column_privilege('authenticated', 'public.organizations', 'created_by', 'UPDATE')
  and not has_column_privilege('authenticated', 'public.organizations', 'id', 'UPDATE')
  and not has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE'),
  'authenticated cannot UPDATE id/created_by columns'
);

-- ---------------------------------------------------------------------------
-- S5: SECURITY DEFINER functions pin search_path; anon executes nothing
-- ---------------------------------------------------------------------------
select is_empty(
  $$ select n.nspname || '.' || p.proname
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%') $$,
  'every SECURITY DEFINER function sets search_path'
);

select is_empty(
  $$ select n.nspname || '.' || p.proname
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private')
       and has_function_privilege('anon', p.oid, 'EXECUTE') $$,
  'anon cannot execute any public/private function'
);

select ok(
  not has_schema_privilege('anon', 'private', 'USAGE'),
  'anon has no usage on schema private'
);

select ok(
  has_function_privilege('authenticated', 'public.create_organization(text, text, text)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.get_my_memberships()', 'EXECUTE'),
  'authenticated can execute the public RPCs'
);

-- ---------------------------------------------------------------------------
-- Reference data and integrity rules
-- ---------------------------------------------------------------------------
select is(
  (select minor_unit from public.currencies where code = 'PKR'),
  2::smallint,
  'PKR has 2 minor units'
);

select is(
  (select minor_unit from public.currencies where code = 'KWD'),
  3::smallint,
  'KWD has 3 minor units'
);

select has_trigger('auth', 'users', 'on_auth_user_created', 'profile trigger exists on auth.users');

select throws_ok(
  $$ insert into public.organizations (name, base_currency, timezone) values ('Bad Zone Org', 'PKR', 'Mars/Olympus') $$,
  'P0001', null,
  'an unknown timezone is rejected'
);

select throws_ok(
  $$ insert into public.organizations (name, base_currency) values ('Bad Currency Org', 'XXX') $$,
  '23503', null,
  'an unsupported currency is rejected'
);

select throws_ok(
  $$ with org as (
       insert into public.organizations (name, base_currency) values ('Invitation Test Org', 'PKR') returning id
     )
     insert into public.invitations (organization_id, role, code_hash, expires_at)
     select id, 'owner', 'hash-owner-role', now() + interval '1 day' from org $$,
  '23514', null,
  'invitations cannot grant the owner role'
);

select * from finish();
rollback;
