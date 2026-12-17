# PropKeep — Progress Log

| Phase | Name | Status |
|---|---|---|
| 0 | Documentation & architecture review | COMPLETE (approved 2026-12-13) |
| 1 | Project foundation | COMPLETE (approved 2026-12-17; on-device checks deferred) |
| 2 | Database & authentication | IN PROGRESS |
| 3 | Properties & units | Not started |
| 4 | Tenants, caretakers & leases | Not started |
| 5 | Rent & payments | Not started |
| 6 | Maintenance | Not started |
| 7 | Expenses & documents | Not started |
| 8 | Notifications | Not started |
| 9 | Dashboard & reports | Not started |
| 10 | QA & Android release | Not started |

---

## Phase 2 — Interim status (2026-12-17, in progress)

Not a completion report: that comes when Phase 2 ends.

- **2A done:** local Supabase (CLI 3.6.0), core schema migration (6 tables, RLS everywhere, `private` helper schema, `create_organization` / `get_my_memberships`), generated types, synthetic seed data with local-only passwords (ADR-020), npm `db:*` / `test:db` / `test:integration` scripts.
- **Tests (executed):** `npm run test:db` 57 PASS · `npm run test:integration` 13 PASS · `npm run check` PASS (99 unit tests) · `npm run db:reset` clean.
- **Next:** 2B, the auth UI (P2.F4 → P2.F6): register, login, logout, session persistence, OTP password reset, onboarding, role-based navigation.
- **Every Supabase command** run is recorded in `docs/supabase-command-log.txt`.
- **To resume:** Docker Desktop running → `npm run db:start` → Node 24 (`nvm use 24.18.0`).

---

## Phase 0 — Completion Report (2026-12-13)

### 1. Implemented Features
None (documentation-only phase, by design).

### 2. Files Created
- `docs/implementation-plan.md`
- `docs/architecture-decisions.md` (ADR-001 … ADR-018, all *Proposed*)
- `docs/testing-strategy.md`
- `docs/progress.md`

### 3. Files Modified
None. Existing `CLAUDE.md`, `propkeep-product-requirements.md`, `propkeep-tech-architecture.md` untouched.

### 4. Database Changes
None. Proposed schema in `docs/implementation-plan.md` §3.3.

### 5. Tests Executed
Not applicable — no code.

### 6. Issues Found
- Docs referenced by CLAUDE.md do not exist under those names; architecture doc markdown is malformed.
- PRD vs architecture conflicts (tenant web portal, tenant identity, edge functions vs RPC, maintenance statuses, who records payments).
- Missing tables: tenants, invitations, property_assignments, activity_log, device_push_tokens, currencies.
- Caretaker management absent from CLAUDE.md phase list → added to Phase 4.

### 7. Remaining Issues / Environment blockers
- Docker Desktop not running (required from Phase 2).
- JDK 17, Android Studio, Android SDK, emulator not installed (required for emulator verification; mandatory by Phase 6).
- No hosted Supabase project yet (required for physical-device testing).
- Not a git repository.

### 8. Phase Status
**COMPLETE** — all recommended decisions approved on 2026-12-13.

### 9. Next Phase
Phase 1 — Project foundation (Expo app scaffold, strict TS, Router, Paper theme, TanStack Query, Supabase client, env validation, base components, lint/test tooling).

---

## Phase 1 — Completion Report (2026-12-13)

### 1. Implemented Features
- Expo SDK 58 app (React Native 0.88, React 19.3, TypeScript 6 strict + `noUncheckedIndexedAccess`).
- Expo Router with `Stack.Protected` guards: `(auth)` welcome area, `/owner`, `/caretaker`, `/tenant` role areas, not-found screen, root `ErrorBoundary`.
- React Native Paper MD3 light/dark theme (with success/warning tokens) mapped onto the navigation theme.
- TanStack Query client: retries only transient errors; mutations never auto-retry (prevents duplicate payments).
- Zod-validated public env config; the app refuses to start with a service-role/secret key and shows a "Configuration required" screen when values are missing.
- Supabase client singleton with Keystore-backed chunked SecureStore session storage (ADR-017) and AppState-aware token refresh.
- Session provider (signed in/out tracking; role resolution is Phase 2).
- Live "Server connection" check on the welcome screen (Supabase Auth health endpoint).
- Reusable components: `Screen`, `LoadingState`, `EmptyState`, `ErrorState`, `QueryStateView`, `FormTextInput` (RHF + Zod), `MoneyText`, `ConfigErrorScreen`.
- `AppError` + `toAppError()` mapping Postgres/PostgREST/Auth/network errors to user-safe messages.
- Money utilities: string-based decimal parsing to integer minor units, deterministic formatting, overflow-safe sums.
- ESLint guardrails: no privileged-key literals in `src/`; UI (`src/app`, `src/components`) cannot import the Supabase client.

### 2. Files Created
`package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `eslint.config.js`, `jest.config.js`, `jest.setup.js`, `.gitignore`, `.env.example`, `.nvmrc`, `README.md`, `.vscode/extensions.json`, `assets/images/*` (Expo template icons/splash),
`src/app/_layout.tsx`, `src/app/+not-found.tsx`, `src/app/(auth)/{_layout,index}.tsx`, `src/app/{owner,caretaker,tenant}/{_layout,index}.tsx`,
`src/components/{screen,states,query-state-view,form-text-input,money-text,config-error-screen}.tsx`,
`src/features/auth/{access.ts,auth-service.ts,session-provider.tsx}`, `src/features/system/{connection-service.ts,use-connection-status.ts}`,
`src/lib/{env,errors,money,query-client,secure-session-storage,supabase}.ts`, `src/providers/app-providers.tsx`, `src/theme/{theme,use-app-theme}.ts`,
`__tests__/lib/{money,env,errors,secure-session-storage,supabase-client}.test.ts`, `__tests__/features/{access,connection-service}.test.ts`, `__tests__/components/{states,form-text-input}.test.tsx`, `__tests__/navigation/root-navigation.test.tsx`, `__tests__/security/no-client-secrets.test.ts`, `test/test-utils.tsx`,
`docs/expo-agent-notes.md` (Expo template AGENTS.md).

### 3. Files Modified / Moved
- `propkeep-product-requirements.md` → `docs/product-requirements.md` (moved, unchanged).
- `propkeep-tech-architecture.md` → `docs/architecture.md` (moved; broken Markdown repaired; note added pointing to ADRs).
- `docs/architecture-decisions.md` (ADRs accepted; ADR-016 env naming, ADR-017 finalised, ADR-019 added), `docs/implementation-plan.md`, `docs/testing-strategy.md` (marked approved).
- Git repository initialised (nothing committed yet).

### 4. Database Changes
None (Phase 2).

### 5. Tests Executed

| Test | Result |
|---|---|
| TypeScript compilation (`tsc --noEmit`, includes tests) | PASS |
| Linting (`expo lint`) | PASS |
| Unit tests (money, env, errors, secure storage, access, connection service, Supabase client config) | PASS |
| Component tests (states, QueryStateView, FormTextInput + Zod, MoneyText) | PASS |
| Navigation tests (real route tree: guards per role, not-found, config-error screen) | PASS |
| Security static test (no privileged keys in `src/`, empty `.env.example`) | PASS |
| **Total Jest** | **11 suites, 99 tests PASS** |
| `expo-doctor` | PASS (20/20) |
| Android JS bundle (`expo export --platform android`, Hermes) | PASS |
| App launch on Android emulator/device | NOT RUN — JDK 17 / Android SDK / emulator not installed |
| Live connection to a Supabase project | NOT RUN — no local stack (Docker not running) or hosted project configured yet |

### 6. Issues Found
- **Node 20 unsupported by SDK 58** (requires ≥ 22.13). Node 24.18.0 was already installed via nvm; pinned in `.nvmrc`/`engines`. Commands were run with Node 24 on PATH; the system default is still Node 20 — run `nvm use 24.18.0`.
- `npx expo install … -- --save-dev` placed test packages in `dependencies` → reinstalled as devDependencies.
- React Native Paper's `adaptNavigationTheme` is type-incompatible with expo-router 58 themes → colours mapped directly.
- Windows drive-letter casing (`d:` vs `D:`) made `renderRouter('./src/app')` load React twice → tests resolve the app dir from `__dirname`.
- RHF `handleSubmit` is not directly assignable to RN `onPress` in React 19 types → use `onPress={() => void handleSubmit(fn)()}` (convention for all forms).
- ADR-017 finalised as chunked SecureStore (no extra crypto dependency).

### 7. Remaining Issues
- On-device launch not verified (needs Android tooling).
- `npm audit`: 3 moderate advisories in `minimatch` via `@expo/fingerprint` (build-time tooling, not shipped in the app). The only automatic fix downgrades Expo to SDK 52 — not applied; revisit on the next Expo patch.
- ~~Nothing is committed to git yet.~~ Superseded: Phase 1 was committed (`e39c0d0`…`1de19aa`).

### 8. Phase Status
**NEEDS REVIEW** — all automated checks pass; on-device launch pending Android tooling.

**Approved 2026-12-17 → COMPLETE**, with deferrals: on-device launch (P1.F6) before Phase 6; live Supabase connection (P1.F3.T6) verified in Phase 2; `npm audit` moderate advisories in build tooling accepted. Re-verified that day: `npm run check` (11 suites / 99 tests PASS) and the web build renders the configuration screen with no console errors.

**Update 2026-12-17 (Phase 2 start):** the deferred live-connection check (P1.F3.T6) now PASSES against the local Supabase stack — the welcome screen shows "Connected to server".

### 9. Next Phase
Phase 2A — Supabase local setup (`supabase init`), migrations for currencies, profiles, organizations, organization_members, invitations, activity_log; authorization helper functions; `create_organization()` RPC; RLS on every table; pgTAP + multi-user integration tests. Phase 2B — register/login/logout, session persistence, OTP password reset, role resolution and role-based navigation. **Requires Docker Desktop running.**
