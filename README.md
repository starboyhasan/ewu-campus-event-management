# EWU Campus Event Management System

**CSE302: Database Systems, Final Project · East West University, Dhaka**

A campus event platform with three separate panels:
- **Admin:** approves events and manages everything
- **Organizer:** plans events and tracks attendance
- **Student:** discovers events, registers and gives feedback

It is built on a normalized **PostgreSQL** schema with triggers, Row Level Security and **17 nested-query functions** that you can run live in the app.

🔗 **Live site:** https://ewu-campus-event-management.vercel.app · 📦 **Source:** https://github.com/starboyhasan/ewu-campus-event-management

| Demo account | Password | Lands on |
|---|---|---|
| `admin@ewu.demo` | `Demo@12345` | `/admin` |
| `organizer@ewu.demo` | `Demo@12345` | `/organizer` |
| `student@ewu.demo` | `Demo@12345` | `/student` |

The sign-in page has one-click buttons that fill these in. The 32 other seeded accounts (for example `rafi.ahmed@ewu.demo`) use `Ewu@2026!`.

---

## Highlights for the CSE302 grading criteria

| Criterion | Where to look |
|---|---|
| **ER model, keys and normalization** | [ER diagram](docs/ER_DIAGRAM.md) · [Relational schema](docs/RELATIONAL_SCHEMA.md) · [1NF→2NF→3NF](docs/NORMALIZATION.md) |
| **Nested SQL in the backend** | [NESTED_QUERIES.md](docs/NESTED_QUERIES.md) · [nested-queries.sql](docs/nested-queries.sql) · the **SQL Query Lab** page in every panel (`/admin/queries`, `/organizer/queries`, `/student/queries`) |
| **CRUD from the GUI** | Admin: users, departments, clubs, club members, venues, categories, events, announcements. Organizer: own events and announcements. Student: registrations, feedback, profile, club membership |
| **Distinct user roles** | [ROLES.md](docs/ROLES.md): enforced in the Next.js proxy, server actions **and** PostgreSQL RLS |

![ER diagram](docs/images/er-diagram.png)

## Screenshots

Captured by Playwright from the running app with the seed data. All 33 are listed in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md).

### Admin panel

| Dashboard (KPIs and charts) | Approval queue with clash detection |
|---|---|
| <img src="docs/screenshots/10-admin-dashboard.png" alt="Admin dashboard" width="100%"> | <img src="docs/screenshots/11-admin-approval-queue.png" alt="Approval queue" width="100%"> |

| Reports (nested queries) | SQL Query Lab |
|---|---|
| <img src="docs/screenshots/17-admin-reports.png" alt="Admin reports" width="100%"> | <img src="docs/screenshots/18-admin-query-lab.png" alt="Admin SQL Query Lab" width="100%"> |

### Organizer panel

| Dashboard | Event form with free-venue lookup |
|---|---|
| <img src="docs/screenshots/20-organizer-dashboard.png" alt="Organizer dashboard" width="100%"> | <img src="docs/screenshots/27-organizer-free-venues.png" alt="Free venues lookup" width="100%"> |

| Feedback and missing ratings | Reports (loyal members, ALL / ANY) |
|---|---|
| <img src="docs/screenshots/24-organizer-feedback.png" alt="Organizer feedback" width="100%"> | <img src="docs/screenshots/25-organizer-reports.png" alt="Organizer reports" width="100%"> |

### Student panel

| Dashboard with recommendations | Browse events (seats remaining) |
|---|---|
| <img src="docs/screenshots/30-student-dashboard.png" alt="Student dashboard" width="100%"> | <img src="docs/screenshots/31-student-browse.png" alt="Browse events" width="100%"> |

| Friendly error when an event is full | Feedback |
|---|---|
| <img src="docs/screenshots/41-event-full-error.png" alt="Event full error" width="100%"> | <img src="docs/screenshots/33-student-feedback.png" alt="Student feedback" width="100%"> |

### SQL Query Lab: relational division (double NOT EXISTS) run live

<img src="docs/screenshots/19-query-lab-relational-division.png" alt="Relational division in the SQL Query Lab" width="100%">

### Public pages, mobile and dark mode

| Landing page | Sign in |
|---|---|
| <img src="docs/screenshots/01-landing.png" alt="Landing page" width="100%"> | <img src="docs/screenshots/02-login.png" alt="Sign in" width="100%"> |

| Mobile dashboard | Mobile drawer | Dark mode |
|---|---|---|
| <img src="docs/screenshots/42-mobile-student-dashboard.png" alt="Mobile dashboard" width="100%"> | <img src="docs/screenshots/43-mobile-drawer.png" alt="Mobile drawer" width="100%"> | <img src="docs/screenshots/44-dark-mode.png" alt="Dark mode" width="100%"> |

## Features

- **Student:** browse and filter events (seats remaining computed by a correlated subquery); register or cancel, with full, past-deadline and duplicate registrations blocked by the database; recommendations; feedback after attending; join and leave clubs; edit profile
- **Organizer:** create and edit own events (each goes to approval); live free-venue lookup; mark attendance and export it as CSV; announcements; feedback analytics; reports such as "most loyal members" (relational division)
- **Admin:** KPI dashboard and charts; approval queue with double-booking detection; full CRUD on every entity; reports
- **Database rules as triggers:**
  - no overlapping approved bookings at a venue
  - `max_participants` ≤ venue capacity
  - registration only for approved events, before the deadline and while seats remain
  - feedback only after attending
  - only an Admin can change roles

Full list: [docs/FEATURES.md](docs/FEATURES.md)

## Tech stack

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui (Base UI) · lucide-react · Recharts · react-hook-form + zod · **Supabase** (PostgreSQL 17 + Auth, `@supabase/ssr`) · Playwright · Vercel. Details: [docs/TOOLS.md](docs/TOOLS.md)

## Setup

```bash
# 1. clone
git clone https://github.com/starboyhasan/ewu-campus-event-management.git
cd ewu-campus-event-management
npm install

# 2. environment
cp .env.example .env.local
#   set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
#   (SUPABASE_SERVICE_ROLE_KEY is needed only for scripts/seed-users.ts)

# 3. database: run the migrations in order, then the seed
#    with the Supabase CLI:
supabase link --project-ref <ref>
supabase db push                       # runs supabase/migrations/*.sql
psql "$DATABASE_URL" -f supabase/seed.sql
#    or paste each file into the Supabase SQL editor in this order:
#    20261130000001_schema → …02_auth_helpers_triggers → …03_rls →
#    …04_nested_queries → …05_admin_user_management → seed.sql

# 4. (optional) re-create or repair the demo logins through the Admin API
npm run seed:users

# 5. run
npm run dev                            # http://localhost:3000
```

### Verify

```bash
npm run typecheck && npm run lint && npm run build
npx playwright test --project=chromium              # 32 end-to-end tests
PLAYWRIGHT_BASE_URL=https://ewu-campus-event-management.vercel.app npx playwright test --project=chromium
psql "$DATABASE_URL" -f supabase/tests/business_rules_test.sql   # 13 trigger/RLS tests, all PASS
```

## Folder structure

```
├─ supabase/
│  ├─ migrations/          versioned SQL: schema, triggers, RLS, nested queries, admin RPC
│  ├─ seed.sql             realistic EWU data (35 users, 9 clubs, 10 venues, 31 events, 331 registrations, 128 feedback)
│  └─ tests/               business_rules_test.sql (proves every trigger rejects bad data)
├─ src/
│  ├─ proxy.ts             layer 1 role guard (Next.js 16 "proxy", formerly middleware)
│  ├─ app/
│  │  ├─ (auth)/           login, signup, server actions
│  │  ├─ admin/            admin panel (dashboard, approvals, reports, queries, CRUD pages)
│  │  ├─ organizer/        organizer panel
│  │  └─ student/          student panel
│  ├─ components/          data table, CRUD manager, event form, query lab, charts, ui/
│  └─ lib/                 supabase clients, auth guards, validation, server actions, query catalog
├─ e2e/                    Playwright tests and screenshot capture
├─ scripts/seed-users.ts   demo accounts via the Supabase Admin API (service role, local only)
└─ docs/                   report source material (see below)
```

## Documentation (`docs/`)

[ER_DIAGRAM](docs/ER_DIAGRAM.md) · [RELATIONAL_SCHEMA](docs/RELATIONAL_SCHEMA.md) · [schema.dbml](docs/schema.dbml) · [NORMALIZATION](docs/NORMALIZATION.md) · [ROLES](docs/ROLES.md) · [NESTED_QUERIES](docs/NESTED_QUERIES.md) · [nested-queries.sql](docs/nested-queries.sql) · [FEATURES](docs/FEATURES.md) · [TOOLS](docs/TOOLS.md) · [SCREENSHOTS](docs/SCREENSHOTS.md) · [DECISIONS](docs/DECISIONS.md) · [PROGRESS](docs/PROGRESS.md) · [BLOCKERS](docs/BLOCKERS.md)

## Security notes

- No secrets are committed: `.env*` is git-ignored except `.env.example`.
- The app uses only the publishable (anon) key. The service-role key is read only by `scripts/seed-users.ts` on your own machine.
- RLS is enabled on all 11 tables. The Supabase security advisor reports **0 errors**.

---

CSE302 Database Systems — East West University
