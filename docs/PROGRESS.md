# Progress: live checklist

Every box is ticked only after it was verified. Evidence is shown next to each item.

## Phase 1: Plan
- [x] Repo structure: Next.js 16 + TypeScript strict + Tailwind 4 + shadcn/ui
- [x] `docs/PROGRESS.md`, `docs/DECISIONS.md` (20 decisions), `docs/BLOCKERS.md`

## Phase 2: Database
- [x] 11 tables in 3NF, with PK / FK / UNIQUE / CHECK / NOT NULL constraints and indexes. 5 versioned migrations in `supabase/migrations/`.
- [x] **The migrations rebuild the database from scratch.** All 5 migrations plus `seed.sql` were replayed into an empty `public` schema inside a rolled-back transaction. Result: 11 tables, 11 with RLS, 41 policies, 20 public functions, and 35 users / 31 events / 331 registrations / 128 feedback rows.
- [x] Triggers block double booking, over-capacity events, full events, registration after the deadline, non-approved events, and feedback without attendance. `supabase/tests/business_rules_test.sql`: **13/13 PASS**.
- [x] RLS on every table (11/11, 41 policies)
- [x] 17 nested-query functions + 2 views covering every required subquery type. Each was checked with `execute_sql` while impersonating the right role, and each returned rows.
- [x] Seed data: 8 departments, 3 roles, 35 users (2 admins, 5 organizers, 28 students with EWU-style IDs), 9 clubs, 10 venues, 31 events in all statuses, 331 registrations, 128 feedback rows, 11 announcements
- [x] Security advisor: **0 errors** (1 WARN, leaked-password protection, which is a dashboard-only setting; see BLOCKERS B-3). Performance advisor: only INFO "unused index" on FK indexes, which are kept on purpose.

## Phase 3: Auth and roles
- [x] Sign up (always Student), log in, log out; `on_auth_user_created` sync trigger
- [x] Layer 1: `src/proxy.ts`. Layer 2: `requireRole` / `assertRole`. Layer 3: RLS.
- [x] Three panel layouts (Admin, Organizer, Student), each with its own sidebar and a mobile drawer
- [x] Demo accounts log in through GoTrue (HTTP 200 with a token for all three) and `scripts/seed-users.ts`

## Phase 4: CRUD (verified by Playwright, then confirmed in the live database)
- [x] Departments · [x] Categories · [x] Venues · [x] Clubs · [x] Club members (composite key) · [x] Users (create, promote, delete) · [x] Announcements · [x] Events (organizer create, edit, delete; admin create, edit, delete) · [x] Registrations · [x] Feedback · [x] Profile · [x] Join / leave club
- [x] After the test run, the database contains no leftover E2E rows (each test creates its data and then deletes it)

## Phase 5: Role features
- [x] Approval queue (approve, reject with a reason, clash flag; the database blocks approving a clash)
- [x] Register / cancel (full, deadline and duplicate registrations blocked)
- [x] Attendance marking (single and bulk) and CSV export
- [x] Feedback only after attendance
- [x] Announcements
- [x] Recommendations
- [x] Venue availability

## Phase 6: SQL Query Lab, reports and charts
- [x] `/admin/queries`, `/organizer/queries`, `/student/queries`: SQL source read live from `pg_get_functiondef`, a subquery-type badge, parameter inputs, and a **Run** button that shows a result table
- [x] Admin reports, organizer reports, and dashboard charts

## Phase 7: Tests
- [x] `npm run typecheck`: 0 errors
- [x] `npm run lint`: 0 errors, 0 warnings
- [x] `npm run build`: succeeds
- [x] Playwright: **32/32 passing locally**. The suite covers:
  - login as every role
  - each role blocked from the other panels
  - CRUD
  - double booking blocked
  - full event blocked
  - feedback only after attendance
  - every Query Lab query returns rows

## Phase 8: Deploy
- [x] Vercel project `ewu-campus-event-management`, with env vars for production, preview and development
- [x] Production: https://ewu-campus-event-management.vercel.app (READY)
- [x] **Playwright 32/32 passing against the live URL**, which logs in as all three roles
- [x] Vercel runtime errors: none
- [x] Public GitHub repo: https://github.com/starboyhasan/ewu-campus-event-management (public, `main`; created and pushed with `gh`, verified with `gh repo view`)
- [x] Supabase Auth Site URL / redirect URLs include the Vercel URL. Checked against the live auth server: `redirect_to=https://ewu-campus-event-management.vercel.app/auth/callback` is honoured, and an unknown site (`evil.example.com`) falls back to the Site URL. `http://localhost:3000/**` is not on the list yet (optional; see BLOCKERS B-2).

## Phase 9: Docs and screenshots
- [x] ER_DIAGRAM.md (Mermaid) + `images/er-diagram.png`
- [x] RELATIONAL_SCHEMA.md + schema.dbml
- [x] NORMALIZATION.md
- [x] ROLES.md
- [x] NESTED_QUERIES.md + nested-queries.sql (exported from the live catalog)
- [x] FEATURES.md
- [x] TOOLS.md
- [x] SCREENSHOTS.md + 33 screenshots in `docs/screenshots/`
- [x] README.md (live URL, setup, demo accounts, folder structure)
- [x] No secrets committed; `.env.example` provided
