# PropKeep — Testing Strategy

_Last updated: 2026-12-13 · Status: Approved 2026-12-13_

## 1. Principles
1. **Security is tested at the database**, independently of the UI. RLS and RPC authorization are verified with real JWTs for multiple users, roles and organizations.
2. **Money logic is tested exhaustively** with deterministic fixtures — both in SQL (where it is enforced) and in TypeScript (where it is parsed/formatted).
3. A test is only reported as PASS if it was actually executed. Environment gaps are reported as BLOCKED with the missing prerequisite.
4. **Synthetic data only** (e.g. "Test Owner A", "unit-101@example.test"). No real people, addresses or phone numbers.

## 2. Test layers and tools

| Layer | Tool | What it covers | Runs against |
|---|---|---|---|
| Static | `tsc --noEmit` (strict), ESLint (`eslint-config-expo`) | Types, lint rules, banned patterns (e.g. service-role key in `src/`) | Source |
| Unit | Jest (`jest-expo` preset) | Money parse/format, period/due-date maths, Zod schemas, error mapping, status label mapping | Pure TS |
| Component | React Native Testing Library | Forms (validation messages, submit disabled), loading/empty/error states, role-based redirects | Mocked services / QueryClient |
| Database | pgTAP via `npx supabase test db` | Constraints, triggers, exclusion constraints, allocation rules, state machine, RLS per role using `set local role authenticated` + `request.jwt.claims` | Local Supabase (Docker) |
| Integration | Jest (node environment, separate project) + supabase-js | Real sign-up/sign-in, service functions, RPCs, storage policies, cross-org attempts via the public API | Local Supabase (Docker) |
| E2E (optional, Phase 10) | Maestro | Demo journey on emulator | Dev/release build + local or demo Supabase |
| Manual | Checklist in `docs/progress.md` | Physical device install, camera/gallery, push delivery, offline/poor network behaviour | APK |

### Why these tools
- `jest-expo` is the Expo-supported Jest preset; Vitest does not support React Native well.
- pgTAP ships with the Supabase CLI — no extra infrastructure.
- Maestro is a single binary that drives Android emulators with YAML flows; only introduced if Phase 10 time allows (Detox is heavier to configure on Windows).

## 3. Authorization test matrix (grows each phase)

Fixture: **Org A** (Owner A, Caretaker A1 assigned to Property A1 only, Tenant A1 on Unit A1-101, Tenant A2 on Unit A1-102), **Org B** (Owner B, Tenant B1), plus an **unaffiliated user** and **anon**.

For every table/RPC/bucket, each actor is tested for SELECT / INSERT / UPDATE / DELETE (or EXECUTE) with expected allow/deny:

| Actor | Own org data | Other org data | Unassigned property (same org) | Other tenant (same property) |
|---|---|---|---|---|
| Owner A | full | deny | full | full |
| Caretaker A1 | scoped by role | deny | deny | read where needed for assigned property |
| Tenant A1 | own lease/charges/payments/requests only | deny | deny | deny |
| Unaffiliated / anon | deny | deny | deny | deny |

Also tested explicitly:
- Self-escalation: inserting/updating own `organization_members` row; changing `organization_id` on an existing row; attaching a child row to another org's parent (composite FK).
- Calling SECURITY DEFINER RPCs with another org's IDs.
- Storage: download/list/upload under another org's or another tenant's path; signed URL creation without access.
- A schema-level test that asserts **every table in `public` has RLS enabled**.

## 4. Financial test catalogue (Phase 5 / 9)
Full payment · partial payment · multiple payments to one charge · one payment across multiple charges · overpayment → credit → auto-applied to next generated charge · currency mismatch rejected · zero/negative/over-precision amounts rejected · duplicate charge generation (run generator twice, concurrently) · due-day 31 in February · overdue boundary at org-timezone midnight · voided payment releases allocations · report totals per currency with known fixture answers · empty datasets return zeros, not nulls/errors.

## 5. Per-phase gate
A phase is complete only when:
1. `npm run typecheck`, `npm run lint`, `npm test` pass.
2. From Phase 2: `npx supabase db reset` applies all migrations cleanly; `npx supabase test db` and `npm run test:integration` pass.
3. App bundles for Android (`npx expo export --platform android`), and — once the SDK is installed — launches on an emulator.
4. Previous phases' suites still pass (regression).
5. Results are recorded in `docs/progress.md` with honest PASS / FAIL / NOT RUN (reason).

## 6. Planned npm scripts
```
typecheck         tsc --noEmit
lint              expo lint
test              jest --selectProjects unit
test:integration  jest --selectProjects integration   (requires local Supabase running)
test:db           supabase test db
db:reset          supabase db reset
db:types          supabase gen types typescript --local > src/types/database.ts
```

## 7. Secrets in tests
Integration tests read the local anon and service-role keys from `npx supabase status -o env` at runtime (local-only keys). They are never committed and never placed under `EXPO_PUBLIC_*`. Hosted project keys are never used by automated tests.

## 8. Implemented (Phase 2A, 2026-12-17)
- Database tests: `supabase/tests/database/01_schema.test.sql` (schema-wide guarantees: RLS on every public table, no anon grants, pinned search_path, no anon EXECUTE) and `02_rls_core.test.sql` (role matrix for Phase 2 tables).
- Integration tests: `__tests__/integration/` (Jest project `integration`, `jest-expo/node` preset). Helpers create synthetic users with random passwords and delete them afterwards.
- Seed: `npm run db:reset` loads `supabase/seed.sql`; demo passwords per ADR-020.
