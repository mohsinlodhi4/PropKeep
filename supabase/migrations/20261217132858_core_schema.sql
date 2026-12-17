-- =============================================================================
-- PropKeep — core schema (Phase 2A)
--
-- Tables:    currencies, profiles, organizations, organization_members,
--            invitations, activity_log
-- Functions: private.* authorization helpers (used by RLS policies),
--            public.create_organization(), public.get_my_memberships()
--
-- Security model (ADR-002, ADR-004, ADR-005):
--   * The organization is the tenancy boundary.
--   * RLS is enabled on every table in this migration, default-deny.
--   * Clients never write roles: memberships are created only by trusted
--     SECURITY DEFINER functions.
--   * The anon role has no access to any table.
--   * Helper functions live in schema `private`, which PostgREST does not
--     expose, so they cannot be called as API endpoints.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Private schema for helpers (not in the API's exposed schemas)
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------
create type public.org_role as enum ('owner', 'caretaker', 'tenant');

-- -----------------------------------------------------------------------------
-- Generic trigger: keep updated_at current
-- -----------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- currencies — ISO-4217 reference data (ADR-006)
-- minor_unit = number of decimal places; amounts are stored as integer minor
-- units (e.g. PKR 1,500.50 -> 150050).
-- -----------------------------------------------------------------------------
create table public.currencies (
  code       char(3)  primary key check (code ~ '^[A-Z]{3}$'),
  name       text     not null check (char_length(name) between 1 and 100),
  minor_unit smallint not null check (minor_unit between 0 and 4)
);

insert into public.currencies (code, name, minor_unit) values
  ('PKR', 'Pakistani rupee',        2),
  ('USD', 'US dollar',              2),
  ('GBP', 'Pound sterling',         2),
  ('EUR', 'Euro',                   2),
  ('AED', 'UAE dirham',             2),
  ('SAR', 'Saudi riyal',            2),
  ('QAR', 'Qatari riyal',           2),
  ('CAD', 'Canadian dollar',        2),
  ('AUD', 'Australian dollar',      2),
  ('OMR', 'Omani rial',             3),
  ('KWD', 'Kuwaiti dinar',          3),
  ('BHD', 'Bahraini dinar',         3),
  ('JPY', 'Japanese yen',           0);

alter table public.currencies enable row level security;

create policy "currencies: signed-in users can read"
  on public.currencies for select
  to authenticated
  using (true);

-- Reference data is maintained by migrations only.
revoke all on public.currencies from anon;
revoke insert, update, delete, truncate on public.currencies from authenticated;

-- -----------------------------------------------------------------------------
-- profiles — one row per auth user, created by trigger on sign-up
-- -----------------------------------------------------------------------------
create table public.profiles (
  id         uuid        primary key references auth.users (id) on delete cascade,
  full_name  text        not null default '' check (char_length(full_name) <= 200),
  phone      text        check (phone is null or char_length(phone) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Runs as the function owner because the new user has no session yet.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 200)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;

-- -----------------------------------------------------------------------------
-- organizations — the tenancy boundary (ADR-002)
-- -----------------------------------------------------------------------------
create table public.organizations (
  id                              uuid        primary key default gen_random_uuid(),
  name                            text        not null check (char_length(btrim(name)) between 2 and 120),
  base_currency                   char(3)     not null references public.currencies (code),
  timezone                        text        not null default 'Asia/Karachi',
  -- Repairs estimated above this amount need owner approval (Phase 6).
  -- Expressed in minor units of base_currency; 0 = every repair needs approval.
  repair_approval_threshold_minor bigint      not null default 0 check (repair_approval_threshold_minor >= 0),
  created_by                      uuid        references public.profiles (id) on delete set null,
  created_at                      timestamptz not null default now(),
  updated_at                      timestamptz not null default now()
);

create index organizations_base_currency_idx on public.organizations (base_currency);
create index organizations_created_by_idx on public.organizations (created_by);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function private.set_updated_at();

-- An org's timezone decides when rent becomes overdue (ADR-007), so it must be
-- a real IANA zone. CHECK constraints must be immutable, hence a trigger.
create function private.validate_organization_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone: %', new.timezone using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger organizations_validate_timezone
  before insert or update of timezone on public.organizations
  for each row execute function private.validate_organization_timezone();

alter table public.organizations enable row level security;

-- -----------------------------------------------------------------------------
-- organization_members — who belongs to which org, with which role (ADR-004)
-- A user may hold different roles in different orgs, one role per org.
-- -----------------------------------------------------------------------------
create table public.organization_members (
  organization_id uuid            not null references public.organizations (id) on delete cascade,
  user_id         uuid            not null references public.profiles (id) on delete cascade,
  role            public.org_role not null,
  created_at      timestamptz     not null default now(),
  primary key (organization_id, user_id)
);

create index organization_members_user_id_idx on public.organization_members (user_id);

alter table public.organization_members enable row level security;

-- -----------------------------------------------------------------------------
-- invitations — one-time codes (ADR-009). Table only; create/accept/revoke
-- RPCs arrive in Phase 4. Only a hash of the code is stored.
-- -----------------------------------------------------------------------------
create table public.invitations (
  id              uuid            primary key default gen_random_uuid(),
  organization_id uuid            not null references public.organizations (id) on delete cascade,
  role            public.org_role not null check (role in ('caretaker', 'tenant')),
  tenant_id       uuid,           -- FK to public.tenants added in Phase 4
  code_hash       text            not null unique,
  expires_at      timestamptz     not null,
  accepted_by     uuid            references public.profiles (id) on delete set null,
  accepted_at     timestamptz,
  revoked_at      timestamptz,
  created_by      uuid            references public.profiles (id) on delete set null,
  created_at      timestamptz     not null default now(),
  constraint invitations_expiry_after_creation check (expires_at > created_at),
  constraint invitations_acceptance_complete check ((accepted_by is null) = (accepted_at is null)),
  constraint invitations_not_accepted_and_revoked check (accepted_at is null or revoked_at is null)
);

create index invitations_organization_id_idx on public.invitations (organization_id);
create index invitations_accepted_by_idx on public.invitations (accepted_by);
create index invitations_created_by_idx on public.invitations (created_by);

alter table public.invitations enable row level security;

-- -----------------------------------------------------------------------------
-- activity_log — insert-only audit trail written by the database (ADR-012)
-- -----------------------------------------------------------------------------
create table public.activity_log (
  id              bigint      generated always as identity primary key,
  organization_id uuid        not null references public.organizations (id) on delete cascade,
  actor_id        uuid        references public.profiles (id) on delete set null,
  action          text        not null check (char_length(action) between 1 and 100),
  entity_type     text        not null check (char_length(entity_type) between 1 and 100),
  entity_id       uuid,
  summary         text        not null check (char_length(summary) between 1 and 500),
  metadata        jsonb       not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index activity_log_org_created_idx on public.activity_log (organization_id, created_at desc);
create index activity_log_actor_id_idx on public.activity_log (actor_id);

alter table public.activity_log enable row level security;

-- -----------------------------------------------------------------------------
-- Authorization helpers (S4: SECURITY DEFINER avoids RLS recursion when a
-- policy needs to look at organization_members; search_path is pinned).
-- -----------------------------------------------------------------------------
create function private.is_org_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = (select auth.uid())
  );
$$;

create function private.has_org_role(p_organization_id uuid, p_roles public.org_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = (select auth.uid())
      and m.role = any (p_roles)
  );
$$;

-- Who may see whose profile (S6: tenants must not discover other tenants):
--   * everyone sees their own profile;
--   * owners and caretakers see every member of their organizations;
--   * any member sees the owners and caretakers of their organizations.
create function private.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_profile_id = (select auth.uid())
    or exists (
      select 1
      from public.organization_members me
      join public.organization_members them
        on them.organization_id = me.organization_id
      where me.user_id = (select auth.uid())
        and them.user_id = p_profile_id
        and (me.role in ('owner', 'caretaker') or them.role in ('owner', 'caretaker'))
    );
$$;

-- -----------------------------------------------------------------------------
-- RLS policies (all scoped to `authenticated`; anon matches none)
-- -----------------------------------------------------------------------------

-- profiles
create policy "profiles: read own and co-members by role"
  on public.profiles for select
  to authenticated
  using ((select private.can_view_profile(id)));

create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- organizations
create policy "organizations: members can read"
  on public.organizations for select
  to authenticated
  using ((select private.is_org_member(id)));

create policy "organizations: owners can update"
  on public.organizations for update
  to authenticated
  using ((select private.has_org_role(id, array['owner']::public.org_role[])))
  with check ((select private.has_org_role(id, array['owner']::public.org_role[])));

-- organization_members: read own rows; owners read all rows of their org.
-- No INSERT/UPDATE/DELETE policies: roles are written only by trusted functions (S3).
create policy "organization_members: read own or as owner"
  on public.organization_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_org_role(organization_id, array['owner']::public.org_role[]))
  );

-- invitations: owners can read their org's invitations. Writes via RPC (Phase 4).
create policy "invitations: owners can read"
  on public.invitations for select
  to authenticated
  using ((select private.has_org_role(organization_id, array['owner']::public.org_role[])));

-- activity_log: owners read their org's log. Caretaker access (assigned
-- properties only) is added with property_assignments in Phase 4.
create policy "activity_log: owners can read"
  on public.activity_log for select
  to authenticated
  using ((select private.has_org_role(organization_id, array['owner']::public.org_role[])));

-- -----------------------------------------------------------------------------
-- Table privileges (defence in depth on top of RLS)
-- -----------------------------------------------------------------------------
revoke all on public.profiles, public.organizations, public.organization_members,
              public.invitations, public.activity_log
  from anon;

revoke insert, update, delete, truncate on
  public.profiles, public.organizations, public.organization_members,
  public.invitations, public.activity_log
  from authenticated;

-- Only these columns may be changed by their owners through the API.
grant update (full_name, phone) on public.profiles to authenticated;
grant update (name, base_currency, timezone, repair_approval_threshold_minor)
  on public.organizations to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: create_organization — the caller becomes its first owner (ADR-005)
-- -----------------------------------------------------------------------------
create function public.create_organization(
  p_name          text,
  p_base_currency text,
  p_timezone      text default 'Asia/Karachi'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_name    text := btrim(coalesce(p_name, ''));
  v_org_id  uuid;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to create an organization.' using errcode = '42501';
  end if;

  if char_length(v_name) not between 2 and 120 then
    raise exception 'Organization name must be between 2 and 120 characters.' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.currencies c where c.code = upper(btrim(p_base_currency))) then
    raise exception 'Unsupported currency.' using errcode = 'P0001';
  end if;

  if not exists (select 1 from pg_catalog.pg_timezone_names t where t.name = p_timezone) then
    raise exception 'Unknown timezone.' using errcode = 'P0001';
  end if;

  insert into public.organizations (name, base_currency, timezone, created_by)
  values (v_name, upper(btrim(p_base_currency)), p_timezone, v_user_id)
  returning id into v_org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org_id, v_user_id, 'owner');

  insert into public.activity_log (organization_id, actor_id, action, entity_type, entity_id, summary)
  values (v_org_id, v_user_id, 'organization.created', 'organization', v_org_id,
          'Created organization "' || v_name || '"');

  return v_org_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- RPC: get_my_memberships — role resolution for navigation. Runs with the
-- caller's rights, so RLS limits it to their own memberships.
-- -----------------------------------------------------------------------------
create function public.get_my_memberships()
returns table (
  organization_id   uuid,
  organization_name text,
  role              public.org_role,
  base_currency     char(3),
  timezone          text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select o.id, o.name, m.role, o.base_currency, o.timezone
  from public.organization_members m
  join public.organizations o on o.id = m.organization_id
  where m.user_id = (select auth.uid())
  order by o.name;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges (S5). Postgres grants EXECUTE to PUBLIC by default and
-- Supabase also grants it to anon/authenticated: take that away explicitly.
-- -----------------------------------------------------------------------------
revoke execute on function private.set_updated_at()                    from public, anon, authenticated;
revoke execute on function private.handle_new_user()                   from public, anon, authenticated;
revoke execute on function private.validate_organization_timezone()    from public, anon, authenticated;

revoke execute on function private.is_org_member(uuid)                         from public, anon;
revoke execute on function private.has_org_role(uuid, public.org_role[])       from public, anon;
revoke execute on function private.can_view_profile(uuid)                      from public, anon;
grant  execute on function private.is_org_member(uuid)                         to authenticated;
grant  execute on function private.has_org_role(uuid, public.org_role[])       to authenticated;
grant  execute on function private.can_view_profile(uuid)                      to authenticated;

revoke execute on function public.create_organization(text, text, text) from public, anon;
revoke execute on function public.get_my_memberships()                  from public, anon;
grant  execute on function public.create_organization(text, text, text) to authenticated;
grant  execute on function public.get_my_memberships()                  to authenticated;
