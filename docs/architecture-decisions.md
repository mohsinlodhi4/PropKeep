# PropKeep — Architecture Decision Records

Status legend: **Proposed** · **Accepted** · **Superseded**. All ADRs below were approved on 2026-12-13.

Each ADR records context, the decision, and consequences. Source documents:
`propkeep-product-requirements.md` (PRD) and `propkeep-tech-architecture.md` (ARCH).

---

## ADR-001 — Single Expo Android app for all three roles

- **Status:** Accepted (2026-12-13)
- **Context:** PRD §4 recommends tenants and caretakers use "a simple, mobile-friendly web portal" so tenants need not install an app. ARCH §3 says "the initial release can use one mobile application for all three roles" and ARCH §15 postpones a separate web dashboard. These conflict.
- **Decision:** Build one Expo app with role-based route groups `(owner)`, `(caretaker)`, `(tenant)`. Android is the only release target for the MVP. Keep code web-compatible where cheap (Expo Router + React Native Paper both support web) so a tenant web portal can be added later from the same codebase without a rewrite.
- **Consequences:** Tenants must install the APK for the demo. A web portal becomes a later, additive phase (react-native-web + Cloudflare Pages), not a separate project.

## ADR-002 — Organization is the tenancy boundary; every org-owned row carries `organization_id`

- **Status:** Accepted (2026-12-13)
- **Decision:** All business tables carry `organization_id NOT NULL`. Child rows must belong to the same organization as their parent; enforce with **composite foreign keys** (e.g. `units (organization_id, property_id) → properties (organization_id, id)`) so a crafted request cannot attach a unit to another org's property.
- **Consequences:** Slight schema verbosity; strong integrity guarantee that RLS policies can rely on.

## ADR-003 — Tenants are org-scoped records, optionally linked to a login

- **Status:** Accepted (2026-12-13)
- **Context:** ARCH ER diagram links `PROFILES ||--o{ LEASES`, i.e. a tenant must already be a registered user. But ARCH §7.3 says the owner creates the tenant and lease *before* the tenant is invited and creates an account. A tenant may also never install the app.
- **Decision:** Add a `tenants` table (`organization_id`, name, phone, email, `user_id NULL → profiles`). Leases reference `tenants.id`. Accepting a tenant invitation sets `tenants.user_id`.
- **Consequences:** Owners can manage tenants who never sign in. Tenant RLS = "rows whose lease's `tenant_id` belongs to a tenant record with `user_id = auth.uid()`".

## ADR-004 — Roles: membership roles + derived tenant access

- **Status:** Accepted (2026-12-13)
- **Decision:**
  - `organization_members(organization_id, user_id, role)` with `role ∈ {owner, caretaker, tenant}`.
  - Caretaker property scope via `property_assignments(organization_id, property_id, user_id)`.
  - Tenant data scope derived from `tenants.user_id` → leases.
  - Roles are only ever written by trusted SQL functions (organization creation, invitation acceptance). No RLS policy lets a user insert/update their own membership.
  - The client reads role only to choose navigation; **all authorization is enforced by RLS**.
- **Consequences:** A user may hold different roles in different orgs. MVP UI assumes one active organization per session with a simple switcher if a user has more than one.

## ADR-005 — Trusted business operations as PostgreSQL functions (RPC), not Edge Functions

- **Status:** Accepted (2026-12-13)
- **Context:** Operations such as "record payment + allocate to charges", "accept invitation", "approve repair" must be atomic. supabase-js from an Edge Function cannot run a multi-statement transaction; it would need a direct Postgres connection, adding complexity and a cold-start hop.
- **Decision:** Implement multi-step / privileged operations as PL/pgSQL functions called via `supabase.rpc()`. Each function:
  - validates the caller with the same helper functions RLS uses,
  - runs in a single transaction,
  - uses `SECURITY DEFINER` only where it must write rows the caller cannot write directly, always with `SET search_path = ''` and explicit authorization checks,
  - writes to `activity_log`.
  
  Edge Functions are reserved for things that need secrets or outbound HTTP: sending Expo push notifications (`EXPO_ACCESS_TOKEN`), and any future payment-provider webhooks.
- **Consequences:** Business rules live close to the data and are testable with pgTAP. Fewer moving parts. Requires disciplined SQL review.

## ADR-006 — Money stored as integer minor units with ISO-4217 currency

- **Status:** Accepted (2026-12-13)
- **Decision:** `amount_minor BIGINT` + `currency CHAR(3)` (FK to a small `currencies(code, minor_unit)` reference table). TypeScript uses integer arithmetic only; formatting via `Intl.NumberFormat` using the currency's minor unit. Zod schemas parse user-entered decimal strings to minor units without `parseFloat` math.
- **No currency conversion in MVP** (ARCH §15). Each lease has one currency; payments allocated to a charge must match its currency (DB-enforced). Dashboards **group totals by currency** rather than summing across currencies. Organization has a `base_currency` used as the default for new leases/expenses.
- **Consequences:** No rounding errors; multi-currency is representable now, convertible later.

## ADR-007 — Rent ledger: charges, payments, allocations; status is derived

- **Status:** Accepted (2026-12-13)
- **Decision:**
  - `rent_charges` unique on `(lease_id, period_start)` → duplicate generation is impossible at DB level.
  - `payments` are never hard-deleted; corrections are made by **voiding** (with reason, actor, timestamp).
  - `payment_allocations` trigger enforces: same lease, same currency, Σ allocations ≤ payment amount, Σ allocations on a charge ≤ charge amount.
  - Unallocated payment remainder = tenant credit (advance payment). When new charges are generated, available credit is auto-allocated oldest-first.
  - Charge status (`paid`, `partially_paid`, `due`, `overdue`) is **computed** (view/function) from allocations and `due_date` vs. the organization's local date — never stored, so it cannot drift.
  - Every payment stores `recorded_by` and `verification = 'manual_unverified'`; UI labels it "Recorded manually", never "Verified".
- **Consequences:** Accurate partial/advance payment handling; reports read from views.

## ADR-008 — Rent charge generation via `pg_cron` + idempotent SQL function

- **Status:** Accepted (2026-12-13)
- **Decision:** `generate_rent_charges(as_of date)` creates any missing charges for active leases up to the current period. Called (a) when a lease is activated and (b) daily by `pg_cron` (available on Supabase including the free tier). Idempotent thanks to the unique constraint. Due day stored per lease (1–31); months shorter than the due day clamp to the month's last day.
- **Consequences:** No dependence on the phone being on (ARCH §8). Same mechanism later drives rent-due / overdue / lease-expiry reminders.

## ADR-009 — Invitation by one-time code, not email link

- **Status:** Accepted (2026-12-13)
- **Context:** Supabase's built-in email sender on the free tier is heavily rate-limited and not intended for production; email magic links also require Android deep-link configuration. Target users (overseas owners) commonly share details over WhatsApp/SMS.
- **Decision:** Owner creates an invitation (role + tenant record or property assignments). The DB stores a **hash** of a random, single-use, expiring code (e.g. 8 chars, 7-day expiry). The owner shares the code via the Android share sheet. The invitee registers normally, then enters the code; `accept_invitation(code)` (SECURITY DEFINER) validates and creates the membership. Codes can be revoked.
- **Consequences:** Works without SMTP. Brute-force risk mitigated by code entropy, expiry, single-use and attempt limiting in the function.

## ADR-010 — Password reset via email OTP code

- **Status:** Accepted (2026-12-13)
- **Decision:** Use Supabase `resetPasswordForEmail` + `verifyOtp({ type: 'recovery' })` with a 6-digit code typed into the app, instead of a link that needs deep-link handling. Locally, emails are captured by Supabase's bundled Inbucket/Mailpit. For the hosted demo, configure custom SMTP before relying on it with real users.
- **Consequences:** Simpler, testable flow; same pattern reusable for email confirmation.

## ADR-011 — Private storage buckets with path-based RLS

- **Status:** Accepted (2026-12-13)
- **Decision:** Two private buckets, `property-documents` and `maintenance-media`. Object paths start with `{organization_id}/{property_id}/…`. `storage.objects` policies parse the path and reuse the same authorization helpers as table RLS. A `documents` table holds metadata with nullable FKs (`property_id`, `lease_id`, `maintenance_request_id`, `expense_id`) and a `kind` (`ownership`, `lease_agreement`, `receipt`, `invoice`, `photo_report`, `photo_before`, `photo_after`, `other`). Access via short-lived signed URLs. Client enforces size/MIME limits; bucket config enforces them server-side.
- **Consequences:** Uniform permission model for rows and files. Upload foundation is built in Phase 6 (maintenance photos) and reused in Phase 7.

## ADR-012 — Activity log written by the database

- **Status:** Accepted (2026-12-13)
- **Context:** PRD §1.6 requires "activity history showing who performed each action and when". ARCH §6.7 requires logging payments, rent changes and approvals. Neither defines a table.
- **Decision:** `activity_log(organization_id, actor_id, action, entity_type, entity_id, summary, metadata jsonb, created_at)`. Insert-only, written by triggers / RPC functions; no client INSERT/UPDATE/DELETE policy. Read access follows org role (owners: all; caretakers: assigned properties; tenants: none in MVP).

## ADR-013 — Notifications: in-app rows first, push as delivery

- **Status:** Accepted (2026-12-13)
- **Decision:** `notifications` table (recipient `user_id`, `type`, `title`, `body`, entity refs, `read_at`, `dedupe_key UNIQUE`) is created early (Phase 5) so payment/maintenance events can generate rows as they are built. Phase 8 adds `device_push_tokens`, an Edge Function that drains undelivered notifications to Expo Push, invalid-token handling, and scheduled reminders. In-app rows remain the source of truth if push fails.

## ADR-014 — Archive instead of delete for records with history

- **Status:** Accepted (2026-12-13)
- **Decision:** Properties, units, tenants and leases with dependent financial or maintenance history are archived (`archived_at`) rather than deleted. Hard delete allowed only when no dependent rows exist (enforced by `ON DELETE RESTRICT`).

## ADR-015 — Unit occupancy is derived from leases

- **Status:** Accepted (2026-12-13)
- **Decision:** A unit is *occupied* iff it has an active lease covering today. A PostgreSQL exclusion constraint (`btree_gist`, `unit_id WITH =`, `daterange(start_date, end_date) WITH &&`) prevents overlapping active leases on one unit. A separate manual flag `is_available` covers "out of service / under renovation".

## ADR-016 — Environments

- **Status:** Accepted (2026-12-13)
- **Decision:**
  - **Local:** Supabase CLI (`npx supabase`, Docker) for development and all automated DB/RLS tests. Local service-role key is used only by test setup code that runs in Node, never in app code.
  - **Demo (hosted):** one Supabase free-tier project for APK testing on physical devices. Contains only synthetic data.
  - **Production:** separate project with backups/monitoring before any real customer (ARCH §12–13).
  - Client config only via `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase renamed the anon key to "publishable key"; legacy anon JWTs are also accepted), validated with Zod at startup.

## ADR-017 — Session storage

- **Status:** Accepted (2026-12-13)
- **Decision:** Persist Supabase sessions in `expo-secure-store` (Android Keystore-backed) using a **chunked** adapter (`src/lib/secure-session-storage.ts`): the value is split into ≤1800-char chunks plus a manifest key, so no extra crypto dependency is needed. A missing chunk is treated as "signed out" rather than returning a corrupted session. Web (future portal) falls back to browser storage. Supabase's Expo guide suggests `expo-sqlite` localStorage, which is unencrypted, so it was not adopted.
- **Implemented:** Phase 1 (adapter + unit tests). End-to-end persistence across app restarts is verified in Phase 2.

## ADR-018 — Development builds rather than Expo Go

- **Status:** Accepted (2026-12-13)
- **Decision:** Expo Go is acceptable for Phases 1–4. From Phase 6/8 (camera/media, push notifications — remote push is not supported in Expo Go on Android) use a local development build (`npx expo run:android`). Requires JDK 17 + Android SDK.

## ADR-019 — Project layout and toolchain (Expo SDK 58)

- **Status:** Accepted (2026-12-13, Phase 1)
- **Context:** The current Expo template places routes in `src/app/`. ARCH §10 proposed `app/(owner)`, `app/(tenant)`, `app/(caretaker)` route *groups*; groups do not add a URL segment, so three groups each containing `index` would all resolve to `/` and conflict.
- **Decision:**
  - Routes live in `src/app/`; non-route code in `src/components`, `src/features/<feature>` (services + hooks), `src/lib`, `src/theme`, `src/providers`.
  - Unauthenticated screens use the `(auth)` group (URL `/`); role areas use real path segments `/owner`, `/caretaker`, `/tenant`.
  - Root layout uses `Stack.Protected` guards computed by `routeAccess()` (navigation only; RLS is the authorization).
  - ESLint forbids importing `@supabase/supabase-js` or `@/lib/supabase` from `src/app` and `src/components`, and forbids privileged-key literals in `src/`.
  - Toolchain: Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict + `noUncheckedIndexedAccess`), Jest 30 + jest-expo, RNTL 14. **Node ≥ 22.13 required** (pinned in `.nvmrc` = 24.18.0 and `engines`).
- **Consequences:** Clear URLs per role, enforced UI/service separation.

## ADR-020 — Database conventions and local seed data (Phase 2A)

- **Status:** Accepted (2026-12-17, Phase 2A)
- **Context:** The first migration fixes patterns every later table will follow, and the user asked for seed data. Project rules forbid committing passwords or credentials, even for local demo accounts.
- **Decision:**
  - **Authorization helpers live in schema `private`**, which PostgREST does not expose, so they cannot be called as API endpoints. They are `SECURITY DEFINER STABLE` with `search_path = ''` (risk S4) and executable by `authenticated` only.
  - **Defence in depth on top of RLS:** `anon` gets no table privileges at all; clients get no INSERT/UPDATE/DELETE on tables written only by trusted functions (`organization_members`, `invitations`, `activity_log`, `currencies`); UPDATE is granted per column where users may edit (`profiles.full_name/phone`; organization name, currency, timezone, approval threshold). Policies are scoped `to authenticated`.
  - **Function privileges are revoked explicitly** from `public`/`anon` (Postgres and Supabase grant EXECUTE by default); a schema test asserts `anon` can execute no function in `public`/`private`.
  - **Profile visibility:** self; owners and caretakers see all members of their organizations; any member sees the owners and caretakers of their organizations. Tenants never see other tenants (risk S6).
  - **Invitations cannot grant `owner`** (CHECK constraint). Co-owners are out of MVP scope.
  - **Seed data** (`supabase/seed.sql`) is synthetic, uses the reserved `.test` email domain, and mirrors the authorization test fixture. Seed users are inserted **without a usable password**; `npm run db:seed` sets a local-only password from `SEED_DEMO_PASSWORD` in the git-ignored `.env.seed.local`, generated if missing. It is kept out of `.env.local` because Expo loads every variable there into its own process. Scripts and tests read local keys from `npx supabase status` at runtime and refuse non-local URLs (`scripts/lib/local-supabase.cjs`).
  - pgTAP tests build their own fixture (independent IDs) inside a rolled-back transaction; integration tests create and delete their own users. Neither depends on the seed.
- **Consequences:** New tables must add RLS, `to authenticated` policies and explicit privilege revokes in the same migration; the schema tests fail otherwise. The seed is extended phase by phase (properties, leases, …) along the same fixture.
