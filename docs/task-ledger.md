# PropKeep — Task Ledger

The single source of truth for **what is done and what is left**, broken down as
**Phase → Feature → Task**. Every task is tracked twice: once for **development** and once for **testing**.
A task is only *done* when both are done.

_Last updated: 2026-12-13 · Current phase: **Phase 1 (NEEDS REVIEW)** → next: Phase 2_

---

## How to use this ledger

### Status markers

| Marker | Meaning |
|---|---|
| `[ ]` | To do |
| `[~]` | In progress |
| `[x]` | Done (and verified) |
| `[!]` | Blocked — reason in *Notes* |
| `[-]` | Not applicable (e.g. no separate test needed — reason in *Notes*) |

### Columns
- **Dev** — code/config/migration written and reviewed.
- **Test** — the test(s) named in *Notes* were **actually executed and passed**. Never tick Test for an unexecuted test.
- **Notes** — test file / command used as evidence, blocking reason, or decision reference (ADR-xxx).

### Rules
1. Before starting work: mark the task `[~]` in **Dev**.
2. When the code is written: mark **Dev** `[x]`, mark **Test** `[~]`.
3. When the tests pass: mark **Test** `[x]` and fill in *Notes* with the evidence (test file or command).
4. If a test cannot run in this environment: mark **Test** `[!]` with the exact missing prerequisite.
5. A feature is complete when all its tasks are `[x]`/`[-]` in both columns. A phase is complete when all its features are complete **and** the phase completion report is in `docs/progress.md`.
6. New work discovered mid-phase is added as a new task row (next free ID) — never silently done.
7. Task IDs are permanent: `P<phase>.F<feature>.T<task>` (e.g. `P5.F3.T2`). Do not renumber; deprecate with `[-]` and a note.

---

## Phase summary

| Phase | Name | Status |
|---|---|---|
| P0 | Documentation & architecture review | ✅ COMPLETE |
| P1 | Project foundation | 🟡 NEEDS REVIEW — on-device launch blocked |
| P2 | Database & authentication | ⬜ Not started |
| P3 | Properties & units | ⬜ Not started |
| P4 | Tenants, caretakers & leases | ⬜ Not started |
| P5 | Rent & payments | ⬜ Not started |
| P6 | Maintenance | ⬜ Not started |
| P7 | Expenses & documents | ⬜ Not started |
| P8 | Notifications | ⬜ Not started |
| P9 | Dashboard & reports | ⬜ Not started |
| P10 | QA & Android release | ⬜ Not started |

---

## P0 — Documentation & architecture review ✅

### P0.F1 Review & planning

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P0.F1.T1 | Inspect repository, toolchain and all Markdown docs | [x] | [-] | Documentation-only phase |
| P0.F1.T2 | Write `docs/implementation-plan.md` | [x] | [-] | Approved 2026-12-13 |
| P0.F1.T3 | Write `docs/architecture-decisions.md` (ADR-001…018) | [x] | [-] | Approved 2026-12-13 |
| P0.F1.T4 | Write `docs/testing-strategy.md` | [x] | [-] | Approved 2026-12-13 |
| P0.F1.T5 | Write `docs/progress.md` with Phase 0 report | [x] | [-] | |
| P0.F1.T6 | Obtain approval of decisions D1–D7 | [x] | [-] | All recommended options approved |

---

## P1 — Project foundation 🟡

### P1.F1 Repository & documentation hygiene

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F1.T1 | `git init`, `.gitignore` (env, keystores, native dirs) | [x] | [x] | First commit `e39c0d0` contains no `.env*` except example |
| P1.F1.T2 | Move PRD/architecture into `docs/`, repair Markdown | [x] | [-] | Doc-only |
| P1.F1.T3 | README with setup, scripts, structure | [x] | [-] | Doc-only |
| P1.F1.T4 | Pin Node ≥ 22.13 (`.nvmrc`, `engines`) | [x] | [x] | `expo-doctor` 20/20 under Node 24.18 |

### P1.F2 Expo app scaffold & tooling

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F2.T1 | Expo SDK 58 app (TypeScript template), trimmed deps | [x] | [x] | `npx expo-doctor` |
| P1.F2.T2 | TypeScript strict + `noUncheckedIndexedAccess` | [x] | [x] | `npm run typecheck` |
| P1.F2.T3 | ESLint (expo config) + secret-literal & UI→Supabase import guardrails | [x] | [x] | `npm run lint` |
| P1.F2.T4 | Jest 30 + jest-expo + RNTL 14 setup | [x] | [x] | `npm test` (11 suites / 99 tests) |
| P1.F2.T5 | Android JS bundle check script | [x] | [x] | `npm run bundle:android` |

### P1.F3 Configuration & Supabase client

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F3.T1 | Zod-validated public env; reject service-role/secret keys | [x] | [x] | `__tests__/lib/env.test.ts` |
| P1.F3.T2 | `.env.example` with no values | [x] | [x] | `__tests__/security/no-client-secrets.test.ts` |
| P1.F3.T3 | Chunked SecureStore session storage (ADR-017) | [x] | [x] | `__tests__/lib/secure-session-storage.test.ts` |
| P1.F3.T4 | Supabase client singleton + AppState token refresh | [x] | [x] | `__tests__/lib/supabase-client.test.ts` |
| P1.F3.T5 | Connection health check service + hook | [x] | [x] | `__tests__/features/connection-service.test.ts` |
| P1.F3.T6 | Live connection to a real Supabase project | [-] | [!] | Blocked: no local stack (Docker not running) / no hosted project. Re-verify in P2.F1 |

### P1.F4 Navigation

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F4.T1 | Expo Router root layout with `Stack.Protected` guards | [x] | [x] | `__tests__/navigation/root-navigation.test.tsx` |
| P1.F4.T2 | `(auth)` welcome, `/owner`, `/caretaker`, `/tenant` areas (ADR-019) | [x] | [x] | Same test — per-role guard cases |
| P1.F4.T3 | Not-found screen + root ErrorBoundary | [x] | [x] | Same test — not-found case |
| P1.F4.T4 | Config-error screen when env invalid | [x] | [x] | Same test — config case |
| P1.F4.T5 | `routeAccess()` pure guard logic | [x] | [x] | `__tests__/features/access.test.ts` |

### P1.F5 Theme, UI components & error handling

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F5.T1 | Paper MD3 light/dark theme + navigation theme | [x] | [x] | Rendered in navigation & component tests |
| P1.F5.T2 | `Screen`, `LoadingState`, `EmptyState`, `ErrorState` | [x] | [x] | `__tests__/components/states.test.tsx` |
| P1.F5.T3 | `QueryStateView` (loading/error/empty/data) | [x] | [x] | `__tests__/components/states.test.tsx` |
| P1.F5.T4 | `FormTextInput` (RHF + Zod) | [x] | [x] | `__tests__/components/form-text-input.test.tsx` |
| P1.F5.T5 | `AppError` / `toAppError()` mapping | [x] | [x] | `__tests__/lib/errors.test.ts` |
| P1.F5.T6 | Money utilities (minor units) + `MoneyText` | [x] | [x] | `__tests__/lib/money.test.ts`, states test |
| P1.F5.T7 | TanStack Query client (no mutation retries) | [x] | [-] | Config only; behaviour covered via `isRetryable` tests |

### P1.F6 Android verification

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P1.F6.T1 | Install JDK 17, Android Studio, SDK, emulator | [!] | [-] | **User action required** |
| P1.F6.T2 | App launches on Android emulator (dev build) | [-] | [!] | Blocked by P1.F6.T1 |
| P1.F6.T3 | Welcome screen shows "Connected to server" on device | [-] | [!] | Blocked by P1.F6.T1 + P2.F1.T1 |

---

## P2 — Database & authentication ⬜

### P2.F1 Local Supabase & migration tooling

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F1.T1 | Add `supabase` CLI dev dependency, `supabase init`, config | [ ] | [ ] | Requires Docker Desktop running |
| P2.F1.T2 | npm scripts: `db:reset`, `test:db`, `db:types`, `test:integration` | [ ] | [ ] | |
| P2.F1.T3 | Generated DB types in `src/types/database.ts` | [ ] | [ ] | |
| P2.F1.T4 | Jest integration project (node env, reads local keys at runtime) | [ ] | [ ] | |
| P2.F1.T5 | Schema test: every `public` table has RLS enabled | [ ] | [ ] | pgTAP |

### P2.F2 Core schema & authorization helpers

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F2.T1 | `currencies` reference table + seed | [ ] | [ ] | ADR-006 |
| P2.F2.T2 | `profiles` + trigger on `auth.users` insert | [ ] | [ ] | |
| P2.F2.T3 | `organizations` (base_currency, timezone, approval threshold) | [ ] | [ ] | |
| P2.F2.T4 | `organization_members` (owner/caretaker/tenant) | [ ] | [ ] | ADR-004 |
| P2.F2.T5 | `invitations` table (code hash, expiry, single use) | [ ] | [ ] | ADR-009; flows in P4 |
| P2.F2.T6 | `activity_log` (insert-only) | [ ] | [ ] | ADR-012 |
| P2.F2.T7 | Authorization helper functions (`is_org_member`, `has_org_role`, …) | [ ] | [ ] | SECURITY DEFINER, `search_path=''` |
| P2.F2.T8 | RLS policies for all P2 tables | [ ] | [ ] | pgTAP + integration |
| P2.F2.T9 | `create_organization()` RPC (creator becomes owner) | [ ] | [ ] | ADR-005 |
| P2.F2.T10 | `get_my_memberships()` for role resolution | [ ] | [ ] | |

### P2.F3 Authorization tests

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F3.T1 | Fixture: 2 orgs, owner/caretaker/tenant, unaffiliated, anon | [ ] | [ ] | Synthetic data only |
| P2.F3.T2 | Organization isolation (read/write other org denied) | [ ] | [ ] | |
| P2.F3.T3 | Self-escalation attempts (insert/update own membership) denied | [ ] | [ ] | |
| P2.F3.T4 | RPC called without/with wrong membership denied | [ ] | [ ] | |
| P2.F3.T5 | Anonymous access denied everywhere | [ ] | [ ] | |

### P2.F4 Registration, login & logout

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F4.T1 | Auth service functions (sign up / in / out) | [ ] | [ ] | |
| P2.F4.T2 | Zod schemas for auth forms | [ ] | [ ] | |
| P2.F4.T3 | Register screen (incl. email-confirmation state) | [ ] | [ ] | |
| P2.F4.T4 | Login screen | [ ] | [ ] | |
| P2.F4.T5 | Logout (clears session + query cache) | [ ] | [ ] | |

### P2.F5 Session persistence & password reset

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F5.T1 | Session restored after app restart | [ ] | [ ] | Integration + device check |
| P2.F5.T2 | Password reset request (email OTP) | [ ] | [ ] | ADR-010; Inbucket locally |
| P2.F5.T3 | Verify OTP + set new password screen | [ ] | [ ] | |

### P2.F6 Onboarding & role-based navigation

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P2.F6.T1 | Resolve role from `organization_members` in SessionProvider | [ ] | [ ] | |
| P2.F6.T2 | Onboarding: "Create organization" screen | [ ] | [ ] | |
| P2.F6.T3 | Onboarding: "Join with invite code" entry (wired in P4) | [ ] | [ ] | |
| P2.F6.T4 | Active-organization switcher (multi-org users) | [ ] | [ ] | |
| P2.F6.T5 | Role-based redirect tests (owner/caretaker/tenant/no role) | [ ] | [ ] | |

---

## P3 — Properties & units ⬜

### P3.F1 Property schema

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P3.F1.T1 | `properties` table (address fields, `archived_at`) | [ ] | [ ] | |
| P3.F1.T2 | RLS: owner full; caretaker read assigned; tenant none | [ ] | [ ] | |
| P3.F1.T3 | Activity-log triggers for properties | [ ] | [ ] | |

### P3.F2 Property management UI

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P3.F2.T1 | Property service + query hooks | [ ] | [ ] | |
| P3.F2.T2 | Property list (loading/empty/error) | [ ] | [ ] | |
| P3.F2.T3 | Create property form (Zod) | [ ] | [ ] | |
| P3.F2.T4 | Property details screen | [ ] | [ ] | |
| P3.F2.T5 | Edit property | [ ] | [ ] | |
| P3.F2.T6 | Archive / delete (delete only without dependents) | [ ] | [ ] | ADR-014 |

### P3.F3 Unit schema

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P3.F3.T1 | `units` table, composite FK to property, unique label per property | [ ] | [ ] | ADR-002 |
| P3.F3.T2 | RLS for units | [ ] | [ ] | |
| P3.F3.T3 | Cross-org parent attachment rejected | [ ] | [ ] | |

### P3.F4 Unit management UI

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P3.F4.T1 | Unit service + hooks | [ ] | [ ] | |
| P3.F4.T2 | Unit list within property | [ ] | [ ] | |
| P3.F4.T3 | Create / edit unit | [ ] | [ ] | |
| P3.F4.T4 | Availability flag (out of service) | [ ] | [ ] | ADR-015 |
| P3.F4.T5 | Duplicate label & invalid input handling | [ ] | [ ] | |

---

## P4 — Tenants, caretakers & leases ⬜

### P4.F1 Tenant records

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P4.F1.T1 | `tenants` table (optional `user_id`) + RLS | [ ] | [ ] | ADR-003 |
| P4.F1.T2 | Tenant list / create / edit / archive screens | [ ] | [ ] | |

### P4.F2 Invitations

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P4.F2.T1 | `create_invitation()` RPC (hashed code, expiry) | [ ] | [ ] | ADR-009 |
| P4.F2.T2 | `accept_invitation()` RPC (single use, attempt limiting) | [ ] | [ ] | |
| P4.F2.T3 | `revoke_invitation()` RPC | [ ] | [ ] | |
| P4.F2.T4 | Share code via Android share sheet | [ ] | [ ] | |
| P4.F2.T5 | Join-with-code screen wired end to end | [ ] | [ ] | |
| P4.F2.T6 | Tests: expired, reused, revoked, wrong-org, brute force | [ ] | [ ] | |

### P4.F3 Caretakers

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P4.F3.T1 | `property_assignments` table + RLS | [ ] | [ ] | |
| P4.F3.T2 | Invite caretaker + assign/unassign properties UI | [ ] | [ ] | |
| P4.F3.T3 | Caretaker sees only assigned properties (RLS tests) | [ ] | [ ] | |

### P4.F4 Leases

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P4.F4.T1 | `leases` table (rent minor units, due day, deposit, status) | [ ] | [ ] | ADR-006 |
| P4.F4.T2 | Exclusion constraint: no overlapping active leases per unit | [ ] | [ ] | ADR-015 |
| P4.F4.T3 | Lease RLS (owner; caretaker assigned; tenant own) | [ ] | [ ] | |
| P4.F4.T4 | Create lease form (date & amount validation) | [ ] | [ ] | |
| P4.F4.T5 | Renew lease | [ ] | [ ] | |
| P4.F4.T6 | Terminate lease (reason, date) | [ ] | [ ] | |
| P4.F4.T7 | Derived unit occupancy display | [ ] | [ ] | |
| P4.F4.T8 | Upload rental agreement (after P6.F1 storage) | [ ] | [ ] | Depends on P6.F1 |

### P4.F5 Role screens

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P4.F5.T1 | Tenant: my unit & lease screen | [ ] | [ ] | |
| P4.F5.T2 | Caretaker: assigned properties & tenants | [ ] | [ ] | |
| P4.F5.T3 | Tenant cannot see other tenants' leases (RLS tests) | [ ] | [ ] | |

---

## P5 — Rent & payments ⬜

### P5.F1 Rent charges

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P5.F1.T1 | `rent_charges` table, unique `(lease_id, period_start)` | [ ] | [ ] | ADR-007 |
| P5.F1.T2 | `generate_rent_charges()` idempotent, due-day clamping | [ ] | [ ] | ADR-008 |
| P5.F1.T3 | Generate on lease activation | [ ] | [ ] | |
| P5.F1.T4 | `pg_cron` daily job | [ ] | [ ] | |
| P5.F1.T5 | Tests: duplicate/concurrent generation, Feb/31st | [ ] | [ ] | |

### P5.F2 Payments & allocations

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P5.F2.T1 | `payments` table (manual_unverified, recorded_by, void fields) | [ ] | [ ] | |
| P5.F2.T2 | `payment_allocations` + integrity trigger | [ ] | [ ] | Currency, lease, sum limits |
| P5.F2.T3 | `record_payment()` RPC with oldest-first allocation | [ ] | [ ] | |
| P5.F2.T4 | Credit (advance) auto-applied to new charges | [ ] | [ ] | |
| P5.F2.T5 | `void_payment()` RPC releases allocations | [ ] | [ ] | |
| P5.F2.T6 | Tests: full, partial, multiple, cross-charge, advance, invalid, currency mismatch | [ ] | [ ] | |

### P5.F3 Balances & status

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P5.F3.T1 | Balance/status view (paid/partial/due/overdue, org timezone) | [ ] | [ ] | Derived, not stored |
| P5.F3.T2 | Tests: overdue boundary, grace days | [ ] | [ ] | |

### P5.F4 Rent UI

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P5.F4.T1 | Rent dashboard (owner/caretaker) | [ ] | [ ] | |
| P5.F4.T2 | Lease ledger screen | [ ] | [ ] | |
| P5.F4.T3 | Record payment form ("Recorded manually" label) | [ ] | [ ] | |
| P5.F4.T4 | Payment history (tenant & owner views) | [ ] | [ ] | |
| P5.F4.T5 | In-app receipt view | [ ] | [ ] | |

### P5.F5 In-app notification foundation

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P5.F5.T1 | `notifications` table (dedupe key) + RLS | [ ] | [ ] | ADR-013 |
| P5.F5.T2 | Payment-recorded notifications (owner, tenant) | [ ] | [ ] | |
| P5.F5.T3 | Notification list + read/unread | [ ] | [ ] | |
| P5.F5.T4 | Unauthorized payment/notification access tests | [ ] | [ ] | |

---

## P6 — Maintenance ⬜

### P6.F1 Storage foundation

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P6.F1.T1 | Private buckets + size/MIME limits | [ ] | [ ] | ADR-011 |
| P6.F1.T2 | `storage.objects` path-based policies | [ ] | [ ] | |
| P6.F1.T3 | `documents` metadata table + RLS | [ ] | [ ] | |
| P6.F1.T4 | Upload service (camera/gallery) + signed URL viewer | [ ] | [ ] | Dev build required (ADR-018) |
| P6.F1.T5 | Tests: cross-org / cross-tenant file access denied | [ ] | [ ] | |

### P6.F2 Requests & workflow

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P6.F2.T1 | `maintenance_requests` + `maintenance_updates` tables + RLS | [ ] | [ ] | |
| P6.F2.T2 | `transition_maintenance_request()` state machine RPC | [ ] | [ ] | Plan §5 |
| P6.F2.T3 | Approval threshold logic | [ ] | [ ] | |
| P6.F2.T4 | Tests: transition matrix per role | [ ] | [ ] | |

### P6.F3 Maintenance UI

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P6.F3.T1 | Tenant: submit request with photos, category, priority | [ ] | [ ] | |
| P6.F3.T2 | Owner: review, approve / reject with reason | [ ] | [ ] | |
| P6.F3.T3 | Caretaker: assign, estimate, progress updates | [ ] | [ ] | |
| P6.F3.T4 | Before/after photos + invoice upload | [ ] | [ ] | |
| P6.F3.T5 | Completion creates linked expense | [ ] | [ ] | Depends on P7.F1.T1 schema (create early) |
| P6.F3.T6 | Request history timeline | [ ] | [ ] | |
| P6.F3.T7 | Maintenance notifications (new, approval needed, completed) | [ ] | [ ] | |

---

## P7 — Expenses & documents ⬜

### P7.F1 Expenses

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P7.F1.T1 | `expenses` table (category, minor units, currency) + RLS | [ ] | [ ] | |
| P7.F1.T2 | Expense create / edit / void | [ ] | [ ] | |
| P7.F1.T3 | Receipt upload | [ ] | [ ] | |
| P7.F1.T4 | List with filters (property, category, date range) | [ ] | [ ] | |
| P7.F1.T5 | Tests: money validation, isolation | [ ] | [ ] | |

### P7.F2 Documents

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P7.F2.T1 | Property document library (ownership, agreements, receipts) | [ ] | [ ] | |
| P7.F2.T2 | Document permissions per role | [ ] | [ ] | |
| P7.F2.T3 | Tests: private document access | [ ] | [ ] | |

---

## P8 — Notifications ⬜

### P8.F1 Push registration

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P8.F1.T1 | `device_push_tokens` table + RLS | [ ] | [ ] | |
| P8.F1.T2 | Register token on login, remove on logout | [ ] | [ ] | Physical device required |

### P8.F2 Delivery

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P8.F2.T1 | Edge Function `send-push` (Expo Push API) | [ ] | [ ] | `EXPO_ACCESS_TOKEN` as function secret |
| P8.F2.T2 | Receipt handling; disable invalid tokens | [ ] | [ ] | |
| P8.F2.T3 | Failure keeps in-app notification | [ ] | [ ] | |

### P8.F3 Scheduled reminders

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P8.F3.T1 | Rent-due reminders | [ ] | [ ] | |
| P8.F3.T2 | Overdue notifications | [ ] | [ ] | |
| P8.F3.T3 | Lease-expiry reminders | [ ] | [ ] | |
| P8.F3.T4 | Urgent maintenance alerts | [ ] | [ ] | |
| P8.F3.T5 | Dedupe tests | [ ] | [ ] | |

---

## P9 — Dashboard & reports ⬜

### P9.F1 Report functions

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P9.F1.T1 | Portfolio counts (properties, occupied/vacant units) | [ ] | [ ] | |
| P9.F1.T2 | Expected vs collected vs outstanding rent (per currency) | [ ] | [ ] | |
| P9.F1.T3 | Expenses & net income (per currency, date range) | [ ] | [ ] | |
| P9.F1.T4 | Tests: known-answer fixtures, empty data, isolation | [ ] | [ ] | |

### P9.F2 Dashboard UI

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P9.F2.T1 | Owner dashboard tiles | [ ] | [ ] | |
| P9.F2.T2 | Recent maintenance & activity feed | [ ] | [ ] | |
| P9.F2.T3 | Date-range filter | [ ] | [ ] | |
| P9.F2.T4 | Monthly statement screen | [ ] | [ ] | |

---

## P10 — QA & Android release ⬜

### P10.F1 QA

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P10.F1.T1 | Full regression (all automated suites) | [-] | [ ] | |
| P10.F1.T2 | Multi-org role matrix manual run | [-] | [ ] | |
| P10.F1.T3 | Demo journey on emulator (optional Maestro) | [ ] | [ ] | |
| P10.F1.T4 | Demo journey on physical device | [-] | [ ] | |
| P10.F1.T5 | Loading/error/offline review | [-] | [ ] | |
| P10.F1.T6 | Storage & secrets review | [-] | [ ] | |

### P10.F2 Release

| ID | Task | Dev | Test | Notes |
|---|---|---|---|---|
| P10.F2.T1 | Hosted demo Supabase project + synthetic seed | [ ] | [ ] | |
| P10.F2.T2 | Release signing (keystore outside repo) | [ ] | [ ] | |
| P10.F2.T3 | `assembleRelease` APK | [ ] | [ ] | |
| P10.F2.T4 | APK installs and connects to demo backend | [-] | [ ] | |
| P10.F2.T5 | Installation & release instructions | [ ] | [-] | Doc-only |
