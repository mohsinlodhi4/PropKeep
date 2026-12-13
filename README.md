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

## Running

```powershell
npm start              # Metro dev server (Expo Go for early phases)
npm run android        # local development build on emulator/device (needs JDK + Android SDK)
```

## Quality checks

```powershell
npm run typecheck      # tsc --noEmit (strict)
npm run lint           # ESLint (expo config + security/import guardrails)
npm test               # Jest unit, component and navigation tests
npm run check          # all three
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
