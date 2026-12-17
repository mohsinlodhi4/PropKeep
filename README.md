# PropKeep

Android-first property management app for owners who manage rental properties remotely.
Expo (React Native + TypeScript) client, Supabase (Postgres + RLS + Auth + Storage) backend.

> **Status:** Phase 1 (project foundation) — see [docs/progress.md](docs/progress.md).

## Documentation

| Document | Purpose |
|---|---|
| [docs/product-requirements.md](docs/product-requirements.md) | Product requirements (MVP) |
| [docs/architecture.md](docs/architecture.md) | Original technical architecture baseline |
| [docs/architecture-decisions.md](docs/architecture-decisions.md) | Accepted decisions (take precedence over the baseline) |
| [docs/implementation-plan.md](docs/implementation-plan.md) | Phases, schema plan, risks |
| [docs/testing-strategy.md](docs/testing-strategy.md) | Test layers and authorization matrix |
| [docs/phase-requirements.md](docs/phase-requirements.md) | Required tasks, tests and completion criteria per phase |
| [docs/task-ledger.md](docs/task-ledger.md) | Phase → feature → task checklist (dev + test status) |
| [docs/progress.md](docs/progress.md) | Phase completion reports |
| [docs/expo-agent-notes.md](docs/expo-agent-notes.md) | Expo SDK 58 conventions (from the Expo template) |

## Prerequisites (Windows)

- **Node.js ≥ 22.13** (`.nvmrc` pins 24.18.0 → `nvm use 24.18.0`). Expo SDK 58 does not support Node 20.
- Git
- For Android builds: **JDK 17**, **Android Studio** with Android SDK + an emulator (or a physical device with USB debugging).
- From Phase 2: **Docker Desktop** (running) for the local Supabase stack.

## Setup

```powershell
npm install
copy .env.example .env.local   # then fill in the values (see below)
```

`.env.local` (never committed):

| Variable | Value |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase API URL. Local: `http://127.0.0.1:54321` (emulator: `http://10.0.2.2:54321`) |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable / anon key. **Never** the service-role or secret key — the app refuses to start with one. |

Without these values the app starts and shows a "Configuration required" screen.

### Local Supabase backend

The backend runs locally in Docker, managed by the Supabase CLI (a dev dependency; configuration in [supabase/config.jsonc](supabase/config.jsonc)). Docker Desktop must be running.

```powershell
npm run db:start       # start the stack (first run downloads ~7 GB of images)
npx supabase status    # local URLs and keys (publishable key → .env.local)
npm run db:reset       # rebuild the DB from migrations + seed, then set demo passwords
npm run db:types       # regenerate src/types/database.ts after changing a migration
npm run db:stop        # stop; data is kept
```

- **Schema:** SQL migrations in [supabase/migrations/](supabase/migrations/). Row Level Security is enabled on every table; authorization helpers live in the `private` schema (not exposed by the API).
- **Seed data:** [supabase/seed.sql](supabase/seed.sql) creates synthetic demo users and two demo organizations. It contains no passwords. `npm run db:seed` (run automatically by `db:reset`) sets a local-only password on every seed user, taken from `SEED_DEMO_PASSWORD` in the git-ignored `.env.seed.local`, and generates one there if missing.

| Demo account (`@propkeep.test`) | Organization | Role |
|---|---|---|
| `owner.a` | Greenfield Rentals (Demo), PKR | Owner |
| `caretaker.a` | Greenfield Rentals (Demo) | Caretaker |
| `tenant.a1`, `tenant.a2` | Greenfield Rentals (Demo) | Tenant |
| `owner.b` | Harbour View Homes (Demo), GBP | Owner |
| `tenant.b1` | Harbour View Homes (Demo) | Tenant |
| `unaffiliated` | — | none |

| Service | URL |
|---|---|
| API (used by the app) | http://127.0.0.1:54321 |
| Studio (admin UI) | http://127.0.0.1:54323 |
| Mailpit (catches local emails) | http://127.0.0.1:54324 |

Restart the Expo dev server after changing `.env.local`. Every Supabase command run during development, with its purpose, is logged in [docs/supabase-command-log.txt](docs/supabase-command-log.txt).

## Running

```powershell
npm start              # Metro dev server (Expo Go for early phases)
npm run android        # local development build on emulator/device (needs JDK + Android SDK)
```

## Quality checks

```powershell
npm run typecheck      # tsc --noEmit (strict)
npm run lint           # ESLint (expo config + security/import guardrails)
npm test               # Jest unit, component and navigation tests (no backend needed)
npm run check          # all three
npm run test:db        # pgTAP database & RLS tests (local Supabase running)
npm run test:integration # API-level auth/isolation tests (local Supabase running)
npm run bundle:android # verifies the Android JS bundle compiles (no SDK needed)
```

## Project structure

```
src/
  app/            Expo Router routes only — (auth)/, owner/, caretaker/, tenant/
  components/     Reusable UI (Screen, Loading/Empty/Error states, FormTextInput, MoneyText…)
  features/       Feature modules: services (Supabase calls) + hooks (TanStack Query)
  lib/            env validation, Supabase client, errors, money, secure session storage
  providers/      App-wide providers
  theme/          React Native Paper theme
__tests__/        Jest tests (mirrors src/)
test/             Test utilities
docs/             Project documentation
```

Rules: UI never imports the Supabase client directly (lint-enforced); money is integer minor units;
authorization is enforced by Postgres RLS, never by client-side role checks.
