-- =====================================================================
-- Migration 3: Row Level Security on EVERY table (matches docs/ROLES.md)
-- Helper calls are wrapped in (select ...) so Postgres evaluates them once
-- per statement (initPlan) instead of once per row.
-- =====================================================================

alter table public.roles            enable row level security;
alter table public.departments      enable row level security;
alter table public.users            enable row level security;
alter table public.clubs            enable row level security;
alter table public.club_members     enable row level security;
alter table public.venues           enable row level security;
alter table public.event_categories enable row level security;
alter table public.events           enable row level security;
alter table public.registrations    enable row level security;
alter table public.feedback         enable row level security;
alter table public.announcements    enable row level security;

-- Anonymous visitors only need the public catalogue for the landing page.
revoke all on all tables in schema public from anon;
grant select on public.departments, public.clubs, public.venues,
                public.event_categories, public.events, public.roles to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------------- roles (read-only lookup) ----------------
create policy roles_select on public.roles
  for select to anon, authenticated using (true);

-- ---------------- departments ----------------
create policy departments_select on public.departments
  for select to anon, authenticated using (true);
create policy departments_admin_insert on public.departments
  for insert to authenticated with check ((select private.has_role('Admin')));
create policy departments_admin_update on public.departments
  for update to authenticated using ((select private.has_role('Admin')))
  with check ((select private.has_role('Admin')));
create policy departments_admin_delete on public.departments
  for delete to authenticated using ((select private.has_role('Admin')));

-- ---------------- users ----------------
-- Everyone signed in can read the directory (names on events, clubs, feedback).
create policy users_select on public.users
  for select to authenticated using (true);
create policy users_update on public.users
  for update to authenticated
  using (auth_id = (select auth.uid()) or (select private.has_role('Admin')))
  with check (auth_id = (select auth.uid()) or (select private.has_role('Admin')));
create policy users_admin_delete on public.users
  for delete to authenticated
  using ((select private.has_role('Admin')) and auth_id <> (select auth.uid()));
-- INSERT happens only through the auth.users trigger (no insert policy).

-- ---------------- clubs ----------------
create policy clubs_select on public.clubs
  for select to anon, authenticated using (true);
create policy clubs_admin_insert on public.clubs
  for insert to authenticated with check ((select private.has_role('Admin')));
create policy clubs_admin_update on public.clubs
  for update to authenticated using ((select private.has_role('Admin')))
  with check ((select private.has_role('Admin')));
create policy clubs_admin_delete on public.clubs
  for delete to authenticated using ((select private.has_role('Admin')));

-- ---------------- club_members ----------------
create policy club_members_select on public.club_members
  for select to authenticated using (true);
-- Admin adds anyone; a Student may join a club only as a plain Member.
create policy club_members_insert on public.club_members
  for insert to authenticated
  with check (
    (select private.has_role('Admin'))
    or (user_id = (select private.current_user_id())
        and position = 'Member'
        and (select private.has_role('Student')))
  );
create policy club_members_admin_update on public.club_members
  for update to authenticated using ((select private.has_role('Admin')))
  with check ((select private.has_role('Admin')));
create policy club_members_delete on public.club_members
  for delete to authenticated
  using ((select private.has_role('Admin')) or user_id = (select private.current_user_id()));

-- ---------------- venues ----------------
create policy venues_select on public.venues
  for select to anon, authenticated using (true);
create policy venues_admin_insert on public.venues
  for insert to authenticated with check ((select private.has_role('Admin')));
create policy venues_admin_update on public.venues
  for update to authenticated using ((select private.has_role('Admin')))
  with check ((select private.has_role('Admin')));
create policy venues_admin_delete on public.venues
  for delete to authenticated using ((select private.has_role('Admin')));

-- ---------------- event_categories ----------------
create policy event_categories_select on public.event_categories
  for select to anon, authenticated using (true);
create policy event_categories_admin_insert on public.event_categories
  for insert to authenticated with check ((select private.has_role('Admin')));
create policy event_categories_admin_update on public.event_categories
  for update to authenticated using ((select private.has_role('Admin')))
  with check ((select private.has_role('Admin')));
create policy event_categories_admin_delete on public.event_categories
  for delete to authenticated using ((select private.has_role('Admin')));

-- ---------------- events ----------------
-- Public + students: Approved/Completed events. Organizers: also their own.
-- Admin: everything.
create policy events_select_public on public.events
  for select to anon using (status in ('Approved', 'Completed'));
create policy events_select on public.events
  for select to authenticated
  using (
    status in ('Approved', 'Completed')
    or organizer_id = (select private.current_user_id())
    or (select private.has_role('Admin'))
  );
create policy events_insert on public.events
  for insert to authenticated
  with check (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and organizer_id = (select private.current_user_id()))
  );
create policy events_update on public.events
  for update to authenticated
  using (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and organizer_id = (select private.current_user_id()))
  )
  with check (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and organizer_id = (select private.current_user_id()))
  );
create policy events_delete on public.events
  for delete to authenticated
  using (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and organizer_id = (select private.current_user_id())
        and status in ('Pending', 'Rejected'))
  );

-- ---------------- registrations ----------------
create policy registrations_select on public.registrations
  for select to authenticated
  using (
    user_id = (select private.current_user_id())
    or (select private.has_role('Admin'))
    or event_id in (select e.event_id from public.events e
                    where e.organizer_id = (select private.current_user_id()))
  );
create policy registrations_insert on public.registrations
  for insert to authenticated
  with check (
    (select private.has_role('Admin'))
    or ((select private.has_role('Student'))
        and user_id = (select private.current_user_id()))
  );
create policy registrations_update on public.registrations
  for update to authenticated
  using (
    user_id = (select private.current_user_id())
    or (select private.has_role('Admin'))
    or event_id in (select e.event_id from public.events e
                    where e.organizer_id = (select private.current_user_id()))
  )
  with check (
    user_id = (select private.current_user_id())
    or (select private.has_role('Admin'))
    or event_id in (select e.event_id from public.events e
                    where e.organizer_id = (select private.current_user_id()))
  );
create policy registrations_admin_delete on public.registrations
  for delete to authenticated using ((select private.has_role('Admin')));

-- ---------------- feedback ----------------
create policy feedback_select on public.feedback
  for select to authenticated
  using (
    user_id = (select private.current_user_id())
    or (select private.has_role('Admin'))
    or event_id in (select e.event_id from public.events e
                    where e.organizer_id = (select private.current_user_id()))
  );
create policy feedback_insert on public.feedback
  for insert to authenticated
  with check (user_id = (select private.current_user_id()) and (select private.has_role('Student')));
create policy feedback_update on public.feedback
  for update to authenticated
  using (user_id = (select private.current_user_id()))
  with check (user_id = (select private.current_user_id()));
create policy feedback_delete on public.feedback
  for delete to authenticated
  using (user_id = (select private.current_user_id()) or (select private.has_role('Admin')));

-- ---------------- announcements ----------------
-- Readers: campus-wide ones, or ones attached to an event they can see.
create policy announcements_select on public.announcements
  for select to authenticated
  using (
    event_id is null
    or (select private.has_role('Admin'))
    or exists (select 1 from public.events e
               where e.event_id = announcements.event_id
                 and (e.status in ('Approved', 'Completed')
                      or e.organizer_id = (select private.current_user_id())))
  );
create policy announcements_insert on public.announcements
  for insert to authenticated
  with check (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and event_id in (select e.event_id from public.events e
                         where e.organizer_id = (select private.current_user_id())))
  );
create policy announcements_update on public.announcements
  for update to authenticated
  using (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer')) and posted_by = (select private.current_user_id()))
  )
  with check (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer'))
        and posted_by = (select private.current_user_id())
        and event_id in (select e.event_id from public.events e
                         where e.organizer_id = (select private.current_user_id())))
  );
create policy announcements_delete on public.announcements
  for delete to authenticated
  using (
    (select private.has_role('Admin'))
    or ((select private.has_role('Organizer')) and posted_by = (select private.current_user_id()))
  );
