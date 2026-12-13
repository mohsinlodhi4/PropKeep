# PropKeep — Implementation Plan

_Last updated: 2026-12-13 · Status: **Approved 2026-12-13**_

See `docs/architecture-decisions.md` for the decisions referenced as ADR-xxx.

---

## 1. Product summary

PropKeep is an Android-first app that gives owners who live away from their rental properties visibility and control over **money** (rent, expenses), **people** (tenants, caretakers) and **property condition** (complaints, repairs). One Expo app serves three roles — Owner, Caretaker, Tenant — backed by Supabase (Postgres + RLS + Auth + Storage). The data model is multi-tenant (organization = tenancy boundary) from day one.

### MVP demo journey (ARCH §17) — the acceptance test for the whole project
1. Owner registers and creates a property.
2. Owner adds a unit, tenant and lease.
3. System generates a rent charge.
4. Caretaker (or owner) records a rent payment.
5. Tenant reports a maintenance problem with photos.
6. Owner approves the repair estimate.
7. Caretaker completes the repair, uploads photos and invoice.
8. Owner sees updated expenses, repair status and activity history.

---

## 2. Current repository state

| Item | State |
|---|---|
| Source code | None — greenfield |
| Git | Not initialised |
| Docs | `CLAUDE.md`, `propkeep-product-requirements.md`, `propkeep-tech-architecture.md` (root). Files referenced by CLAUDE.md (`TECHNICAL_ARCHITECTURE.md`, `README.md`, `docs/architecture.md`, `docs/product-requirements.md`) do not exist. |
| Node / npm | v20.20.0 / 10.8.2 ✅ |
| Git | 2.55 ✅ |
| Docker | Installed, **daemon not running** (needed for local Supabase from Phase 2) |
| Supabase CLI | Not installed globally — will use `npx supabase` (dev dependency) |
| JDK 17 | **Not installed** (needed for Android builds) |
| Android Studio / SDK / emulator | **Not installed** (needed for Android builds and emulator tests) |

---

## 3. Documentation findings

### 3.1 Inconsistencies
1. **Tenant/caretaker channel:** PRD §4 → web portal, no app install for tenants; ARCH §3/§15 → single mobile app, web dashboard postponed. → ADR-001.
2. **Tenant identity:** ER diagram ties leases to `PROFILES` (registered user) but onboarding (ARCH §7.3) creates the lease before the tenant has an account. → ADR-003 (`tenants` table).
3. **Edge Functions for sensitive ops** vs. need for atomic multi-row transactions. → ADR-005 (Postgres RPC).
4. **Maintenance statuses:** PRD lists `Reported → In Progress → Completed`; the approval workflow (PRD §2, ARCH §7.2) needs more states. → see §5.
5. **Approval threshold:** PRD §2 says configurable; ARCH §7.2 says "later". → Simple org-level threshold column in Phase 6; no UI complexity beyond one setting.
6. **Who records rent:** Demo step 4 says "tenant or caretaker records a payment", but PRD §3 gives recording to caretakers; a tenant self-recording payment is a trust problem. → Proposed: owner/caretaker record; tenant-reported payments postponed (decision D5).
7. **File names:** CLAUDE.md references docs that don't exist; ARCH markdown is malformed (every line wrapped in `**`, escaped brackets) so Mermaid diagrams don't render.

### 3.2 Missing requirements / tables
| Gap | Resolution |
|---|---|
| Caretaker ↔ property assignment | `property_assignments` table (ADR-004) |
| Invitations | `invitations` table + `accept_invitation` RPC (ADR-009) |
| Tenant records independent of logins | `tenants` table (ADR-003) |
| Activity history | `activity_log` table (ADR-012) |
| Push device tokens | `device_push_tokens` table (Phase 8) |
| Maintenance photos/invoices metadata | `documents` with nullable entity FKs (ADR-011) |
| Repair estimate / approval fields | columns on `maintenance_requests` + `maintenance_updates` history |
| Expense ↔ repair link | `expenses.maintenance_request_id` nullable FK |
| Org settings (base currency, timezone, approval threshold) | columns on `organizations` |
| Currency reference data | `currencies(code, minor_unit)` |
| Caretaker management in phase list | Not in any CLAUDE.md phase → added to Phase 4 |
| Organization timezone | Needed for "overdue" and reminder timing |
| Lease end date optional? (periodic tenancies) | Assume `end_date` nullable = open-ended |
| Rent frequency | Assume **monthly only** for MVP |
| Late fees, grace period | Assume none in MVP; grace days column (default 0) for overdue calculation |
| Security deposit lifecycle (refund/deduction) | MVP records amount held only; refunds postponed |
| Videos in complaints (PRD §1.3) | Photos only in MVP; videos postponed (storage quota) |
| Contractors (PRD §1.3) | Free-text contractor name/phone on the request, not a user role |
| Monthly summary emails (PRD §2) | Postponed; in-app monthly report covers it |
| Multi-currency "home currency" view (PRD §2) | Postponed (no conversion; ADR-006) |
| Account deletion / data export | Postponed; note for Play Store / privacy before production |

### 3.3 Proposed core schema (Phase 2–7)

```
profiles(id=auth.users.id, full_name, phone)
currencies(code PK, minor_unit)
organizations(id, name, base_currency, timezone, repair_approval_threshold_minor, created_by)
organization_members(organization_id, user_id, role[owner|caretaker|tenant], UNIQUE(org,user))
invitations(id, organization_id, role, tenant_id?, code_hash, expires_at, accepted_by?, accepted_at?, revoked_at?, created_by)
property_assignments(organization_id, property_id, user_id)
properties(id, organization_id, name, address…, archived_at)
units(id, organization_id, property_id, label, is_available, archived_at)
tenants(id, organization_id, user_id?, full_name, phone, email, archived_at)
leases(id, organization_id, unit_id, tenant_id, start_date, end_date?, rent_amount_minor, currency,
       due_day, deposit_amount_minor, status[draft|active|ended|terminated], termination_reason)
       EXCLUDE overlapping active leases per unit
rent_charges(id, organization_id, lease_id, period_start, due_date, amount_minor, currency, voided_at)
       UNIQUE(lease_id, period_start)
payments(id, organization_id, lease_id, amount_minor, currency, paid_on, method[cash|bank_transfer|online|other],
         reference, verification[manual_unverified], recorded_by, voided_at, void_reason)
payment_allocations(id, organization_id, payment_id, rent_charge_id, amount_minor)
maintenance_requests(id, organization_id, property_id, unit_id?, tenant_id?, reported_by, title, description,
         category, priority[low|medium|urgent], status, assigned_to?, contractor_name?, contractor_phone?,
         estimated_cost_minor?, final_cost_minor?, currency, approved_by?, approved_at?, rejection_reason?)
maintenance_updates(id, organization_id, request_id, author_id, from_status, to_status, comment)  -- append-only
expenses(id, organization_id, property_id, unit_id?, maintenance_request_id?, category, amount_minor, currency,
         expense_date, description, recorded_by, voided_at)
documents(id, organization_id, property_id?, lease_id?, maintenance_request_id?, expense_id?, kind, bucket,
          storage_path, mime_type, size_bytes, uploaded_by)
notifications(id, organization_id, user_id, type, title, body, entity refs, read_at, push_status, dedupe_key UNIQUE)
device_push_tokens(id, user_id, token UNIQUE, platform, last_seen_at, disabled_at)
activity_log(id, organization_id, actor_id, action, entity_type, entity_id, summary, metadata)
```

All org tables: UUID PKs, `created_at`/`updated_at`, composite FKs for same-org integrity (ADR-002), indexes on every FK and on `organization_id`.

---

## 4. Security risks and mitigations

| # | Risk | Mitigation |
|---|---|---|
| S1 | Cross-org data leakage via missing/incorrect RLS | RLS enabled on every table in the same migration that creates it; default-deny; pgTAP + multi-user integration tests per table per role; CI check that no public table has RLS disabled |
| S2 | Child row attached to another org's parent | Composite FKs (ADR-002) |
| S3 | Privilege escalation by self-inserting membership / changing role | No client write policies on `organization_members`, `invitations.accepted_*`; writes only via RPC |
| S4 | RLS recursion / performance (policies querying RLS-protected tables) | `SECURITY DEFINER STABLE` helper functions with `SET search_path = ''`; `(select auth.uid())` pattern; indexes on policy columns |
| S5 | `SECURITY DEFINER` functions abused | Explicit authorization at top of each function; `REVOKE EXECUTE FROM public/anon`; grant to `authenticated` only; tests for unauthorized calls |
| S6 | Tenant sees other tenants' data in same property | Tenant policies keyed on `tenants.user_id`, never on property |
| S7 | Caretaker sees unassigned properties or org-wide financials | Caretaker policies keyed on `property_assignments`; no access to org-level reports |
| S8 | Tampering with money (editing amounts after the fact) | No UPDATE on `amount_minor` after insert; void-and-re-record; `activity_log` |
| S9 | Storage files guessable / public | Private buckets, path-prefix policies, signed URLs with short TTL, MIME/size limits |
| S10 | Service-role key leakage | Never in `EXPO_PUBLIC_*`; ESLint/grep check in tests; local test-only key loaded from `supabase status` at test runtime |
| S11 | Invitation code brute force | High-entropy code, hashed at rest, expiry, single use, attempt limiting |
| S12 | Session token theft on device | SecureStore-backed session (ADR-017) |
| S13 | Free-tier email rate limits break auth flows | OTP flows (ADR-010); custom SMTP before real users |
| S14 | Real personal data in dev/demo | Synthetic seed data only (org policy); separate prod project |
| S15 | Free-tier project pausing / no backups | Documented; production hosting before paying customer |

---

## 5. Maintenance state machine (proposed)

```
reported → under_review → awaiting_approval → approved → in_progress → completed
                       ↘ (estimate ≤ threshold) ─────────↗
awaiting_approval → rejected        any open state → cancelled (owner / reporter)
```
Transitions only through `transition_maintenance_request()` RPC, which validates role and allowed transition and writes `maintenance_updates` + `activity_log`. Tenant-visible labels collapse to **Reported / In Progress / Completed / Closed** (matching PRD §1.3).

---

## 6. Phases

Each phase ends with tests, a completion report, `docs/progress.md` update, and a stop for review.

### Phase 0 — Documentation & architecture review ✅ (this document)

### Phase 1 — Project foundation
- `git init`, `.gitignore` (env, keystores, `android/`, `ios/`), move/clean docs into `docs/` (on approval).
- `create-expo-app` (current stable SDK, TypeScript template) in the repo root; strict TS; path alias `@/`.
- Expo Router with placeholder route groups `(auth)`, `(owner)`, `(caretaker)`, `(tenant)`.
- React Native Paper theme (light/dark tokens), TanStack Query provider, Zod-validated env config, Supabase client singleton.
- Reusable components: `Screen`, `LoadingState`, `EmptyState`, `ErrorState`, `FormTextInput` (RHF-bound), `MoneyText`.
- Error handling: `AppError` type, `toAppError()` mapper for Supabase/PostgREST errors, root error boundary.
- Money utilities (`parseMoney`, `formatMoney`) — pure, unit-tested.
- Tooling: ESLint (Expo config), Jest (`jest-expo`), React Native Testing Library.
- **Tests:** `tsc --noEmit`, lint, unit (money/env), navigation render test, Supabase client config test, `npx expo export --platform android` bundle check (and emulator launch if SDK is installed).

### Phase 2 — Database & authentication
Split into:
- **2A Schema & RLS foundation:** `supabase init`; migrations for `currencies`, `profiles` (+ auth trigger), `organizations`, `organization_members`, `invitations` (table only), `activity_log`; authorization helper functions; `create_organization()` RPC; RLS everywhere; pgTAP tests; generated TS types.
- **2B Auth UI:** register, login, logout, session persistence (ADR-017), password reset via OTP (ADR-010), onboarding choice "Create organization / Join with code" (join wired in Phase 4), role-based redirect.
- **Tests:** migration reset, pgTAP RLS, Node integration tests with 3+ synthetic users in 2 orgs (isolation, self-escalation attempts), component tests for auth forms.

### Phase 3 — Properties & units
- `properties`, `units` + RLS (owner full; caretaker read assigned — assignments arrive in Phase 4 but policy is written now).
- CRUD screens, archive, unit availability; derived occupancy display deferred until leases exist (Phase 4).
- **Tests:** CRUD service integration, Zod validation, duplicate unit label per property (unique constraint), org isolation, empty/error states.

### Phase 4 — Tenants, caretakers & leases
- `tenants`, `property_assignments`, `leases` (+ exclusion constraint), invitations: create/share/revoke/accept RPCs (ADR-009).
- Owner screens: tenant list/detail, lease create/renew/terminate, caretaker invite & property assignment.
- Tenant screens: my lease/unit. Caretaker screens: assigned properties & tenants.
- **Tests:** invitation lifecycle (expired, reused, revoked, wrong org), lease date validation, overlapping lease rejection, tenant sees only own lease, caretaker sees only assigned.

### Phase 5 — Rent & payments
- `rent_charges`, `payments`, `payment_allocations`, balance views, `generate_rent_charges()` + `pg_cron`, `record_payment()` (auto-allocates oldest-first, remainder = credit), `void_payment()`.
- `notifications` table + in-app list (ADR-013); payment-recorded notifications.
- Screens: rent dashboard, lease ledger, record payment, payment history, receipt view (in-app receipt; PDF/share postponed unless requested).
- **Tests (priority):** full, partial, multiple-per-charge, advance/credit, overdue by timezone, duplicate generation, currency mismatch, invalid amounts, void, unauthorized access — pgTAP + TS unit tests.

### Phase 6 — Maintenance
- Storage buckets + policies + upload service (ADR-011) — shared foundation.
- `maintenance_requests`, `maintenance_updates`, state-machine RPC (§5), approval threshold.
- Tenant submit with photos; owner review/approve/reject; caretaker assign/estimate/progress/before-after/invoice; completion creates linked expense.
- Requires a development build (ADR-018).
- **Tests:** transition matrix per role, threshold logic, storage policy tests (cross-org / cross-tenant file access denied), signed URL access.

### Phase 7 — Expenses & documents
- `expenses` (+ receipts), document library per property/lease, filtering.
- **Tests:** CRUD, money validation, file access, org isolation.

### Phase 8 — Notifications (push & scheduled)
- `device_push_tokens`, registration on login, Edge Function `send-push` (Expo Push API, receipt handling, disables invalid tokens), `pg_cron` jobs for rent-due, overdue, lease-expiry reminders with `dedupe_key`; urgent maintenance alerts.
- **Tests:** recipient authorization, read/unread, dedupe, invalid token, push failure keeps in-app row.

### Phase 9 — Dashboard & reports
- SQL report functions (per currency): properties, occupied/vacant, expected vs collected, outstanding, expenses, net income, recent maintenance, activity feed, date range; monthly statement screen.
- **Tests:** calculation fixtures with known answers, empty datasets, multiple currencies, isolation.

### Phase 10 — QA & Android release
- Full regression, multi-org role matrix, emulator + physical device, release signing (keystore outside repo), `assembleRelease`, hosted demo Supabase project, install guide, synthetic demo seed.
- Optional: Maestro E2E flows for the demo journey.

---

## 7. Phase dependencies

```
P1 → P2A → P2B → P3 → P4 → P5 → P9
                       ↘ P6 (needs P4 tenants/caretakers; builds storage) → P7 (reuses storage)
                 P5 notifications table → P8 (push + schedules for P5/P6/P4 events)
P8, P9 → P10
```
Environment gates: **Docker running** before P2; **JDK 17 + Android SDK** before P1 emulator verification (bundle check is the fallback) and mandatory before P6; **hosted Supabase project** before physical-device testing (P6 at latest, P10 mandatory).

---

## 8. Postponed (explicitly out of MVP)
Online rent collection, payment gateways, bank reconciliation, accounting, currency conversion, tenant web portal, videos, monthly summary emails, late fees, deposit refunds, tenant self-reported payments (pending D5), offline sync, iOS release.
