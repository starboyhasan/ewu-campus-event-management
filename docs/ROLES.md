# Roles and permissions

There are three roles, stored in `roles` and referenced by `users.role_id`. New sign-ups always get **Student** (the `on_auth_user_created` trigger). Only an **Admin** can change a role (the `users_guard` trigger plus RLS).

## Permission matrix

C = create · R = read · U = update · D = delete · "own" = rows the user owns

| Entity | Admin | Organizer | Student | Public (no login) |
|---|---|---|---|---|
| roles | R | R | R | R |
| departments | CRUD | R | R | R |
| users | CRUD (create/delete through admin RPC; can assign roles) | R directory · U own profile (not role/email) | R directory · U own profile (not role/email) | — |
| clubs | CRUD | R | R | R |
| club_members | CRUD | R | R · C own (as `Member` only) · D own (leave) | — |
| venues | CRUD | R | R | R |
| event_categories | CRUD | R | R | R |
| events | CRUD on all; approve/reject | R approved + own · C own (always Pending) · U own (back to Pending) · D own Pending/Rejected · cancel/complete own | R approved/completed | R approved/completed |
| registrations | CRUD | R/U own events' registrations (mark attendance) | R own · C own (register) · U own (cancel / re-register) | — |
| feedback | R · D | R on own events | CRUD own (C only if attended) | — |
| announcements | CRUD (incl. campus-wide) | R visible · CUD own, only on own events | R (campus-wide + approved events) | — |
| Nested-query RPCs | all Admin queries | Organizer queries | Student queries | none (EXECUTE revoked from `anon`) |

## Three layers of enforcement

### Layer 1: Next.js proxy (middleware), `src/proxy.ts`

- Runs on every request and refreshes the Supabase session cookie.
- Maps a path to the role that owns it: `/admin/**` → Admin, `/organizer/**` → Organizer, `/student/**` → Student (`requiredRoleFor` in `src/lib/roles.ts`).
- If nobody is signed in, it redirects to `/login?next=…`.
- If the signed-in role does not match the path, it redirects to the user's own panel. Example: a student opening `/admin/users` lands on `/student`.

### Layer 2: Server checks

- **Layouts / pages:** `requireRole("Admin" | "Organizer" | "Student")` in each panel's `layout.tsx` and in pages that need the user id (`src/lib/auth.ts`). This still works if the proxy is bypassed.
- **Server actions:** every mutation starts with `assertRole(...)`, which throws on the wrong role. Organizer actions also filter by `organizer_id = me` / `posted_by = me` (ownership check) *before* RLS sees the query. Examples: `src/lib/event-actions.ts`, `src/lib/attendance-actions.ts`, `src/lib/announcement-actions.ts`.
- **SQL Query Lab runner** (`src/lib/query-actions.ts`) runs only functions from the whitelist that are allowed for the caller's role, and coerces every parameter by type.

### Layer 3: Row Level Security, `supabase/migrations/20261130000003_rls.sql`

RLS is **enabled on all 11 tables**, with 41 policies. Role checks go through `private.has_role()` and `private.current_user_id()`. These are SECURITY DEFINER helpers in a schema that is **not exposed** through the API. Each call is wrapped in `(select …)` so Postgres evaluates it once per statement.

Example policies:

```sql
-- organizers may only touch their own events
create policy events_update on public.events for update to authenticated
  using ((select private.has_role('Admin'))
      or ((select private.has_role('Organizer')) and organizer_id = (select private.current_user_id())))
  with check (...same...);

-- a student can only read their own registrations; organizers see their events' registrations
create policy registrations_select on public.registrations for select to authenticated
  using (user_id = (select private.current_user_id())
      or (select private.has_role('Admin'))
      or event_id in (select e.event_id from public.events e
                      where e.organizer_id = (select private.current_user_id())));
```

Triggers add rules that RLS cannot express. For example: an organizer cannot set `status='Approved'`; a student's insert is forced to `attendance_status='Registered'`; only an Admin can change `role_id`.

## Evidence

- `e2e/access-control.spec.ts`: a student opening `/admin/users` and `/organizer/events/new` is redirected; an organizer opening `/admin/approvals` and `/student` is redirected; an admin opening `/student/profile` is redirected; signed-out visitors are sent to `/login`.
- `supabase/tests/business_rules_test.sql`, run as the student (`set local role authenticated` + JWT claims):
  - T10: a student cannot change their own role → `EW007`
  - T11: a student cannot insert an event → RLS `42501`
  - T12: a student cannot run the admin KPI query → `EW007`
- REST API check with the student's JWT: `POST /rest/v1/rpc/get_admin_kpis` → `400 {"code":"EW007","message":"Only administrators can view university KPIs."}`
