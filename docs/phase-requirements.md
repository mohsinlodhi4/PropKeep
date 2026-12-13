# PropKeep — Phase Requirements

Original per-phase tasks, tests and completion criteria as specified by the product owner (moved from `CLAUDE.md` on 2026-12-13).
Task-level tracking lives in [task-ledger.md](task-ledger.md); approved design decisions in [architecture-decisions.md](architecture-decisions.md).


Follow these phases in order. You may propose splitting a phase into smaller tasks, but do not skip phases without explaining why.

## Phase 0 — Documentation and Architecture Review

Tasks:

- Review all Markdown documentation.
- Inspect the existing repository.
- Identify the current application state.
- Review dependencies and environment configuration.
- Identify architectural gaps.
- Prepare implementation milestones.
- Define testing strategy.
- Document architectural decisions.

Deliverables:

- `docs/implementation-plan.md`
- `docs/architecture-decisions.md`
- `docs/testing-strategy.md`
- `docs/progress.md`

Completion criteria:

- Architecture is understood.
- Implementation plan is approved.
- Critical ambiguities are resolved.
- Development phases are clearly defined.

Do not implement product features in this phase.

## Phase 1 — Project Foundation

Tasks:

- Initialize or inspect the Expo project.
- Configure TypeScript strict mode.
- Configure Expo Router.
- Set up React Native Paper.
- Configure TanStack Query.
- Set up Supabase client.
- Configure environment variables.
- Establish a reusable folder structure.
- Implement a consistent theme.
- Create reusable UI components.
- Configure application error handling.

Tests:

- TypeScript compilation.
- Linting.
- Application startup.
- Navigation tests.
- Supabase client configuration tests.

Completion criteria:

- Application launches successfully.
- Navigation works.
- Theme is consistent.
- Supabase connection is configured.
- No exposed secrets.
- No TypeScript errors.

## Phase 2 — Database and Authentication

Tasks:

- Design PostgreSQL schema.
- Create Supabase migrations.
- Implement profiles.
- Implement organizations.
- Implement organization memberships.
- Configure authentication.
- Implement registration, login and logout.
- Implement session persistence.
- Implement password reset.
- Implement role-based navigation.

Implement RLS policies from the beginning.

Tests:

- Database migration tests.
- User registration.
- Login and logout.
- Session persistence.
- Password reset.
- Unauthorized database access.
- Organization isolation.
- Role-based access.

Completion criteria:

- Users can register and authenticate.
- Profiles and organization memberships work.
- Database access is restricted correctly.
- RLS tests pass.

## Phase 3 — Property and Unit Management

Tasks:

- Property creation.
- Property listing.
- Property details.
- Property editing.
- Property deletion or archival.
- Unit creation.
- Unit listing.
- Unit editing.
- Unit status management.
- Property and unit relationships.

Tests:

- CRUD operations.
- Input validation.
- Duplicate and invalid data handling.
- Organization isolation.
- Owner permissions.
- Empty and error states.

Completion criteria:

- Owners can manage their properties and units.
- Unauthorized users cannot access these records.
- All CRUD operations work against Supabase.

## Phase 4 — Tenant and Lease Management

Tasks:

- Tenant invitation workflow.
- Tenant profile management.
- Tenant assignment to units.
- Lease creation.
- Lease start and end dates.
- Monthly rent configuration.
- Security deposit.
- Lease status.
- Lease renewal and termination.
- Tenant-specific application screens.

Tests:

- Tenant invitation.
- Tenant onboarding.
- Lease creation.
- Invalid lease dates.
- Unit occupancy validation.
- Tenant authorization.
- Multiple organization isolation.

Completion criteria:

- Owners can create and manage leases.
- Tenants can only access their own tenancy information.
- Unit occupancy rules are enforced.

## Phase 5 — Rent and Payment Management

Tasks:

- Rent charge generation.
- Rent due dates.
- Rent payment recording.
- Partial payments.
- Advance payments.
- Outstanding balance calculation.
- Overdue rent.
- Payment history.
- Payment receipts.
- Rent dashboard.
- Payment notifications.

Important business rules:

- Never use floating-point arithmetic for monetary calculations.
- Support currency codes.
- A payment can be allocated to one or multiple rent charges.
- A rent charge can receive multiple payments.
- Prevent duplicate charge generation.
- Record who created or modified a payment.
- Manual payment recording must not be presented as bank-verified payment.

Tests:

- Full payment.
- Partial payment.
- Multiple payments against one charge.
- Advance payment.
- Outstanding balance.
- Overdue calculation.
- Duplicate charge prevention.
- Invalid payment amount.
- Unauthorized payment access.

Completion criteria:

- Rent balances are accurate.
- Payment allocations work correctly.
- Owners and tenants see the appropriate payment records.

## Phase 6 — Maintenance Management

Tasks:

- Tenant maintenance requests.
- Photo uploads.
- Request categories.
- Priority levels.
- Maintenance status.
- Owner review.
- Repair approval.
- Caretaker assignment.
- Repair updates.
- Before-and-after photos.
- Invoice uploads.
- Maintenance history.

Tests:

- Tenant complaint creation.
- Image upload.
- Owner approval and rejection.
- Caretaker assignment.
- Status transitions.
- Access control.
- Unauthorized file access.

Completion criteria:

- Complete maintenance workflow works from tenant submission to repair completion.

## Phase 7 — Expenses and Documents

Tasks:

- Expense creation.
- Expense categories.
- Expense dates.
- Expense amounts and currencies.
- Property association.
- Receipt uploads.
- Document management.
- Document permissions.
- Expense listing and filtering.

Tests:

- Expense CRUD.
- Monetary validation.
- File uploads.
- Private document access.
- Organization isolation.

Completion criteria:

- Owners can manage expenses and documents securely.

## Phase 8 — Notifications

Tasks:

- In-app notifications.
- Push notification registration.
- Device token management.
- Rent reminders.
- Overdue notifications.
- Payment notifications.
- Maintenance notifications.
- Lease expiration reminders.

Tests:

- Notification creation.
- Recipient authorization.
- Notification read/unread state.
- Invalid device tokens.
- Push delivery failure handling.
- Duplicate notification prevention where applicable.

Completion criteria:

- Relevant users receive notifications for important events.
- In-app notifications remain available even if push delivery fails.

## Phase 9 — Dashboard and Reports

Tasks:

- Total properties.
- Total occupied and vacant units.
- Total monthly rent.
- Collected rent.
- Outstanding rent.
- Monthly expenses.
- Net rental income.
- Recent maintenance requests.
- Recent activities.
- Date-range filtering.

Tests:

- Financial calculation accuracy.
- Date-range filtering.
- Empty datasets.
- Organization isolation.
- Currency handling.

Completion criteria:

- Owners can understand the status of their rental portfolio from the dashboard.

## Phase 10 — Final QA and Android Release

Tasks:

- Review all application flows.
- Perform regression testing.
- Test role permissions.
- Test multiple organizations.
- Test on an Android emulator.
- Test on a physical Android device.
- Check application startup and navigation.
- Review loading and error states.
- Review performance.
- Review storage security.
- Review environment configuration.
- Generate release APK.
- Document installation instructions.

Completion criteria:

- No critical or high-severity known defects.
- All required workflows pass.
- APK installs successfully.
- APK connects to the intended Supabase environment.
- No development secrets are exposed.
- Release instructions are documented.
