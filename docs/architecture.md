# PropKeep — Technical Architecture

> **Note (2026-12-13):** This is the original architecture baseline. Approved refinements — e.g. trusted
> operations as Postgres RPC functions (ADR-005), a `tenants` table (ADR-003), invite codes (ADR-009) and
> integer minor-unit money (ADR-006) — are recorded in [architecture-decisions.md](architecture-decisions.md)
> and take precedence where they differ.

**Version:** 1.0

**Status:** MVP Architecture

**Platform:** Android-first

**Goal:** Build and demonstrate an affordable property management SaaS before acquiring the first paying client.

---

# 1. Project Overview

PropKeep is a property management application designed for people who own rental properties but live away from them.

The application allows property owners to remotely manage:

- Properties and rental units.
- Tenants and rental agreements.
- Monthly rent and payment history.
- Tenant complaints and maintenance requests.
- Repair approvals and expenses.
- Caretakers and property managers.
- Financial reports and notifications.

## Architecture Objectives

1. Build an Android APK locally using a Windows computer.
2. Minimize infrastructure and hosting costs before acquiring customers.
3. Avoid maintaining a dedicated backend server initially.
4. Support multiple owners, properties, tenants and caretakers.
5. Enforce strict data isolation between different property owners.
6. Keep the architecture scalable for future paying customers.

---

# 2. Recommended Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Mobile application | React Native + Expo + TypeScript | Android application |
| UI components | React Native Paper | Mobile UI components |
| Navigation | Expo Router | Navigation and role-based screens |
| Server state | TanStack Query | API requests and caching |
| Form management | React Hook Form | Form handling |
| Validation | Zod | Input validation |
| Backend | Supabase | Managed backend |
| Database | PostgreSQL | Relational application data |
| Authentication | Supabase Auth | Authentication and sessions |
| Authorization | PostgreSQL RLS | Data access control |
| File storage | Supabase Storage | Documents and photos |
| Server-side logic | Supabase Edge Functions | Trusted business operations |
| Push notifications | Expo Notifications | Android notifications |
| Web hosting (later) | Cloudflare Pages | Landing page or web portal |
| Version control | Git + GitHub | Source control |
| APK generation | Android Studio + Gradle | Local Android builds |

## Why This Stack?

- React Native and Expo allow development of native Android applications using React and TypeScript.
- PostgreSQL is suitable for relational data such as properties, units, tenants, leases and payments.
- Supabase provides authentication, database APIs and file storage without maintaining a VPS.
- Row Level Security ensures users can only access authorized records.
- A separate Node.js backend is unnecessary for the initial MVP.

---

# 3. High-Level System Architecture

```mermaid
flowchart TB
       subgraph CLIENTS["Client Applications"]
           OWNER["Owner - Android App"]
           TENANT["Tenant - Android App"]
           CARETAKER["Caretaker - Android App"]
       end
       subgraph MOBILE["Mobile Application"]
           UI["React Native + Expo + TypeScript"]
           NAV["Expo Router"]
           QUERY["TanStack Query"]
           FORMS["React Hook Form + Zod"]
       end
       subgraph BACKEND["Supabase Managed Backend"]
           AUTH["Supabase Auth"]
           API["Supabase APIs"]
           RLS["PostgreSQL Row Level Security"]
           DB[("PostgreSQL Database")]
           STORAGE["Supabase Storage"]
           EDGE["Edge Functions"]
           AUTH --> API
           API --> RLS
           RLS --> DB
           API --> STORAGE
           API --> EDGE
           EDGE --> DB
           EDGE --> STORAGE
       end
       subgraph NOTIFICATIONS["Notification Delivery"]
           EXPO["Expo Push Service"]
           ANDROID["Android Notification Service"]
       end
       OWNER --> UI
       TENANT --> UI
       CARETAKER --> UI
       UI --> NAV
       UI --> QUERY
       UI --> FORMS
       QUERY --> AUTH
       QUERY --> API
       FORMS --> API
       EDGE --> EXPO
       EXPO --> ANDROID
       ANDROID --> OWNER
       ANDROID --> TENANT
       ANDROID --> CARETAKER
```

### Architecture Notes

- Owner, tenant and caretaker use role-specific interfaces.
- The initial release can use one mobile application for all three roles.
- The mobile application communicates directly with Supabase.
- RLS policies enforce access control at the database level.
- Sensitive operations should execute through Edge Functions.
- Never expose the Supabase service-role key in the mobile application.

---

# 4. Application Modules

## 4.1 Owner Module

- Dashboard and portfolio overview.
- Property and unit management.
- Tenant and lease management.
- Rent tracking and payment history.
- Maintenance requests and repair approvals.
- Expense management.
- Financial reports.
- Document management.
- Caretaker management.
- Notifications and activity history.

## 4.2 Tenant Module

- View assigned property and unit.
- View rental agreement details.
- View rent amount and due dates.
- View payment history.
- Submit maintenance complaints.
- Upload photos of issues.
- Track repair status.
- View relevant notifications.

## 4.3 Caretaker / Manager Module

- View assigned properties.
- View relevant tenant details.
- Record rent received.
- Submit tenant complaints.
- Coordinate repairs.
- Upload before-and-after repair photos.
- Upload invoices and receipts.
- Submit repair estimates for owner approval.

---

# 5. Database Architecture

Use PostgreSQL with UUID primary keys and foreign-key relationships.

## 5.1 Database ER Diagram

```mermaid
erDiagram
       PROFILES ||--o{ ORGANIZATION_MEMBERS : has
       ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : contains
       ORGANIZATIONS ||--o{ PROPERTIES : owns
       PROPERTIES ||--o{ UNITS : contains
       UNITS ||--o{ LEASES : has
       PROFILES ||--o{ LEASES : tenant
       LEASES ||--o{ RENT_CHARGES : generates
       RENT_CHARGES ||--o{ PAYMENT_ALLOCATIONS : receives
       PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
       PROPERTIES ||--o{ MAINTENANCE_REQUESTS : has
       MAINTENANCE_REQUESTS ||--o{ MAINTENANCE_UPDATES : tracks
       PROPERTIES ||--o{ EXPENSES : incurs
       PROFILES ||--o{ NOTIFICATIONS : receives
       ORGANIZATIONS ||--o{ DOCUMENTS : stores
```

## 5.2 Initial Database Tables

| Table | Purpose |
|---|---|
| profiles | User profile information |
| organizations | Owner/property management account |
| organization_members | Owner and staff membership/roles |
| properties | Property records |
| units | Individual rental units |
| leases | Tenant rental agreements |
| rent_charges | Monthly rent obligations |
| payments | Recorded rent payments |
| payment_allocations | Connect payments to rent charges |
| maintenance_requests | Tenant complaints and repair requests |
| maintenance_updates | Repair status history |
| expenses | Property-related expenses |
| documents | Metadata for stored documents |
| notifications | In-app notification records |

## 5.3 Database Design Decisions

### Organizations

Use an organization as the ownership boundary.

Example:

- Organization A belongs to Owner A.
- Organization A has five properties.
- Organization A has two caretakers.
- Organization A has ten tenants.

This structure allows multiple organizations per user in the future.

### Properties and Units

A property can contain multiple units.

Even if a property has only one rental unit, represent it as one property with one unit.

### Leases

A lease connects a tenant to a particular unit for a defined period.

### Rent Charges and Payments

Do not simply store a paid/unpaid field against a tenant.

Instead:

1. Generate monthly rent charges from leases.
2. Record individual payments.
3. Allocate payments to rent charges.
4. Calculate outstanding balances.

This supports partial payments and advance payments.

### Financial Data

- Use PostgreSQL numeric or integer minor units.
- Never use floating-point values for financial amounts.
- Store currency codes with monetary records.
- Support multiple currencies in the database architecture.

### Maintenance

Keep status changes in maintenance_updates so owners can see the history of a complaint.

---

# 6. Authentication and Authorization

Use Supabase Auth for authentication and PostgreSQL Row Level Security (RLS) for authorization.

## Role Permissions

| Role | Data Access |
|---|---|
| Owner | All records within their organization |
| Caretaker | Only assigned properties |
| Tenant | Only their own lease, rent and maintenance records |

## Security Requirements

1. Every organization-owned record must have an organization_id.
2. Verify organization membership before granting access.
3. Caretakers should only access explicitly assigned properties.
4. Tenants should only access their own tenancy information.
5. Storage buckets should be private.
6. Sensitive operations must be validated server-side.
7. Log important actions such as payment entries, rent changes and expense approvals.
8. Never trust role information supplied by the mobile client without verifying it against trusted database records.

**Important:** RLS must be implemented before real tenant or customer data is added.

---

# 7. Core Business Workflows

## 7.1 Rent Management Workflow

```mermaid
flowchart TD
       A["Owner creates lease"] --> B["Set rent amount, currency and due date"]
       B --> C["Generate monthly rent charge"]
       C --> D["Tenant sees outstanding rent"]
       D --> E{"Payment recorded?"}
       E -- "No" --> F["Remain due / become overdue"]
       F --> G["Send reminder"]
       G --> E
       E -- "Yes" --> H["Record payment"]
       H --> I["Allocate payment to rent charge"]
       I --> J{"Fully settled?"}
       J -- "No" --> K["Show partially paid balance"]
       J -- "Yes" --> L["Mark charge paid"]
       L --> M["Notify owner and tenant"]
```

For the MVP, payments should be recorded manually.

Do not claim a payment was verified by a bank or payment provider unless an actual integration confirms it.

## 7.2 Maintenance Workflow

```mermaid
flowchart TD
       A["Tenant reports issue"] --> B["Add description and photos"]
       B --> C["Notify owner / caretaker"]
       C --> D["Review and estimate repair cost"]
       D --> E{"Owner approval required?"}
       E -- "Yes" --> F["Owner approves or rejects"]
       E -- "No" --> G["Proceed under allowed limit"]
       F -- "Rejected" --> H["Record rejection and reason"]
       F -- "Approved" --> I["Assign caretaker / contractor"]
       G --> I
       I --> J["Repair in progress"]
       J --> K["Upload completion photos and invoice"]
       K --> L["Record expense and mark completed"]
       L --> M["Notify owner and tenant"]
```

Allow owners to configure approval thresholds later.

## 7.3 Tenant Onboarding

1. Owner creates a property and unit.
2. Owner creates a tenant profile and lease.
3. Owner invites the tenant.
4. Tenant accepts the invitation and creates an account.
5. Tenant accesses their lease, rent and maintenance sections.

Use a trusted invitation workflow rather than allowing users to assign themselves roles.

---

# 8. Notifications Architecture

Use in-app notifications as the permanent record of events. Push notifications are the delivery mechanism.

| Event | Recipient |
|---|---|
| Rent due soon | Tenant |
| Rent overdue | Owner and tenant |
| Payment recorded | Owner and tenant |
| New maintenance complaint | Owner and caretaker |
| Repair approval requested | Owner |
| Repair completed | Owner and tenant |
| Lease expiring soon | Owner and tenant |

## Implementation

1. Event occurs in the database.
2. In-app notification is created.
3. Trusted backend logic sends a push notification through Expo.
4. Device receives the notification.
5. User opens the relevant screen.

For scheduled reminders, use server-side scheduled jobs. Do not rely on the user's phone being switched on or the application being open.

---

# 9. File Storage Architecture

Use Supabase Storage for:

- Property documents.
- Rental agreements.
- Tenant complaint photos.
- Before-and-after repair photos.
- Repair invoices.
- Expense receipts.

Suggested structure:

```text
property-documents/
     organization-id/
       property-id/
         ownership/
         leases/
         receipts/
maintenance-media/
     organization-id/
       property-id/
         maintenance-request-id/
           report/
           before/
           after/
           invoices/
```

Keep buckets private and store file paths and metadata in PostgreSQL.

Use signed URLs for temporary access to private documents.

---

# 10. Repository Structure

Use a single repository for the initial application.

```text
PropKeep/
│
├── app/
│   ├── (auth)/
│   ├── (owner)/
│   ├── (tenant)/
│   ├── (caretaker)/
│   └── _layout.tsx
│
├── src/
│   ├── components/
│   │
│   ├── features/
│   │   ├── properties/
│   │   ├── tenants/
│   │   ├── leases/
│   │   ├── rent/
│   │   ├── maintenance/
│   │   ├── expenses/
│   │   ├── documents/
│   │   └── notifications/
│   │
│   ├── hooks/
│   ├── lib/
│   ├── schemas/
│   ├── services/
│   ├── types/
│   └── constants/
│
├── supabase/
│   ├── migrations/
│   ├── functions/
│   ├── seed.sql
│   └── config.toml
│
├── assets/
│
├── docs/
│   ├── architecture.md
│   └── product-requirements.md
│
├── .env.example
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

Keep database queries in feature-level service functions rather than directly inside UI components.

---

# 11. Local Development and APK Generation

Since the goal is to build APKs locally, a paid build server is not necessary.

## Required Software

- Node.js LTS
- Git
- Android Studio
- Android SDK and platform tools
- Compatible Java JDK
- VS Code
- Android phone or emulator

## Create Expo Project

```bash
npx create-expo-app@latest PropKeep
cd PropKeep
```

## Install Supabase and Expo Packages

```bash
npx expo install @supabase/supabase-js
npx expo install expo-secure-store
npx expo install expo-notifications
npx expo install expo-device
npx expo install expo-constants
```

Install Expo Router, React Native Paper, TanStack Query, React Hook Form and Zod using their current installation instructions.

## Run Application

```bash
npx expo start
```

## Generate Native Android Project

```bash
npx expo prebuild
```

## Build Locally

```bash
npx expo run:android
```

For a release APK, configure Android signing and run:

```powershell
cd android
.\gradlew.bat assembleRelease
```

Expected output:

```text
android/app/build/outputs/apk/release/
```

Install the APK on a separate Android device before sharing it.

Keep signing keys and passwords outside the Git repository.

---

# 12. Environment Configuration

Example .env.example:

```env
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

These are public client configuration values, not privileged secrets.

Server-side secrets should be stored in Supabase Edge Function secrets:

```text
SUPABASE_SERVICE_ROLE_KEY
EXTERNAL_PAYMENT_PROVIDER_SECRET
EXPO_ACCESS_TOKEN
```

Never put these secrets in the APK, browser or EXPO_PUBLIC variables.

Use separate development and production Supabase projects when onboarding a real customer.

---

# 13. Hosting and Infrastructure Costs

The initial goal is to operate at approximately zero monthly infrastructure cost.

| Service | Purpose | Initial Approach |
|---|---|---|
| Expo | Mobile development | Free tooling |
| Android Studio | APK generation | Free |
| Supabase | Backend and database | Free tier |
| GitHub | Version control | Free tier |
| Cloudflare Pages | Optional web hosting | Free tier |
| Expo cloud builds | Optional APK builds | Build locally |
| Domain | Branding | Optional |

## Free-Tier Considerations

- Supabase Free has resource quotas.
- Projects can pause after inactivity.
- Storage and egress limits apply.
- Backup and recovery provisions may not be sufficient for production.
- Free plans and quotas can change.

For demonstrations, use sample data.

Before onboarding a paying customer, arrange suitable production hosting, automated backups, restore testing, monitoring and data protection.

---

# 14. Development Milestones

| Phase | Deliverable | Completion Criteria |
|---|---|---|
| 1 | Project foundation | Expo app connects to Supabase |
| 2 | Authentication and roles | Owner, tenant and caretaker can sign in |
| 3 | Property management | Owner can create properties and units |
| 4 | Tenant and lease management | Owner can add tenants and create leases |
| 5 | Rent management | Due, paid, partial and overdue rent work correctly |
| 6 | Maintenance management | Tenant can report issues and owner can track them |
| 7 | Expense management | Repair expenses and receipts are recorded |
| 8 | Notifications | Important events generate notifications |
| 9 | Dashboard and reports | Owner sees income, outstanding rent and expenses |
| 10 | Demo release | APK works on a separate Android device |

---

# 15. Features to Postpone

Do not introduce unnecessary complexity before acquiring your first client.

| Feature | Decision |
|---|---|
| Online rent collection | Postpone |
| Payment gateway integrations | Postpone |
| Automated bank reconciliation | Postpone |
| Full accounting system | Postpone |
| AI complaint classification | Postpone |
| Contractor marketplace | Postpone |
| Advanced currency conversion | Postpone |
| Separate web admin dashboard | Postpone |
| Multi-country tenancy workflows | Postpone |
| Complex offline synchronization | Postpone |

Start with manual payment recording, simple financial reporting and a reliable maintenance workflow.

---

# 16. Final Architecture Recommendation

| Layer | Final Choice |
|---|---|
| Mobile | React Native + Expo |
| Language | TypeScript |
| UI | React Native Paper |
| Navigation | Expo Router |
| Server state | TanStack Query |
| Forms | React Hook Form + Zod |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Authorization | RLS |
| File storage | Supabase Storage |
| Server-side logic | Supabase Edge Functions |
| Notifications | Expo Notifications |
| APK builds | Android Studio + Gradle |
| Version control | GitHub |

Build the first version using one Expo application and one Supabase backend.

Do not introduce NestJS, a VPS or a separate web dashboard until a real customer requirement justifies the additional complexity.

---

# 17. First End-to-End Demo Scenario

The first working demonstration should cover this complete journey:

1. Owner registers and creates a property.
2. Owner adds a rental unit, tenant and lease.
3. System generates a rent charge.
4. Tenant or caretaker records a rent payment.
5. Tenant reports a maintenance problem with photos.
6. Owner approves the repair estimate.
7. Caretaker completes the repair and uploads photos and invoice.
8. Owner sees updated expenses, repair status and activity history.

## MVP Success Criterion

An owner can remotely manage a rental property from their Android phone without having to contact the caretaker manually for every update.

---

## Final Recommendation

Build the initial product as a **single React Native + Expo Android application backed by Supabase**.

Use your own Windows computer to develop and generate APKs. Keep the demonstration environment on free tiers with sample data.

Design the database as a multi-tenant SaaS from day one, even if you initially demonstrate the product to only one property owner. This prevents a costly redesign when onboarding additional customers.

