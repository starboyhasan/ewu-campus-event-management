-- =====================================================================
-- Migration 2: identity helpers, auth sync trigger, business-rule triggers
-- All trigger functions live in the non-exposed `private` schema.
-- Friendly errors use custom SQLSTATE class 'EW' so the app can show the
-- message text directly instead of a raw Postgres error.
--   EW001 venue double booking      EW002 capacity exceeds venue
--   EW003 event full                EW004 deadline passed
--   EW005 event not open            EW006 feedback without attendance
--   EW007 permission / workflow     EW008 invalid state change
-- =====================================================================

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------
-- Identity helpers (SECURITY DEFINER so RLS policies on `users` can call
-- them without recursive policy evaluation). Not exposed via the API.
-- ---------------------------------------------------------------------
create or replace function private.current_user_id()
returns bigint
language sql stable security definer set search_path = ''
as $$
  select u.user_id from public.users u where u.auth_id = (select auth.uid())
$$;

create or replace function private.current_role_name()
returns text
language sql stable security definer set search_path = ''
as $$
  select r.role_name
  from public.users u join public.roles r on r.role_id = u.role_id
  where u.auth_id = (select auth.uid())
$$;

create or replace function private.has_role(p_role text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select private.current_role_name()) = p_role, false)
$$;

-- TRUE when the statement is executed by a trusted backend context
-- (migration / seed / service role) rather than an end user.
create or replace function private.is_backend()
returns boolean
language sql stable set search_path = ''
as $$
  select (select auth.uid()) is null
         and current_user in ('postgres', 'service_role', 'supabase_admin')
$$;

grant execute on function private.current_user_id()   to anon, authenticated, service_role;
grant execute on function private.current_role_name() to anon, authenticated, service_role;
grant execute on function private.has_role(text)      to anon, authenticated, service_role;
grant execute on function private.is_backend()        to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Trigger: keep public.users in sync with auth.users
-- New sign-ups always become Students (role escalation only by Admin).
-- ---------------------------------------------------------------------
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta       jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_student_id text  := nullif(trim(v_meta ->> 'student_id'), '');
  v_dept_id    integer;
begin
  if v_student_id is not null and v_student_id !~ '^[0-9]{4}-[1-3]-[0-9]{2}-[0-9]{3}$' then
    v_student_id := null;
  end if;
  -- ignore an already-taken student id instead of failing the sign-up
  if v_student_id is not null
     and exists (select 1 from public.users u where u.student_id = v_student_id) then
    v_student_id := null;
  end if;

  select d.dept_id into v_dept_id
  from public.departments d
  where d.dept_id = case when (v_meta ->> 'dept_id') ~ '^[0-9]+$'
                         then (v_meta ->> 'dept_id')::integer end;

  insert into public.users (auth_id, full_name, email, student_id, dept_id, role_id)
  values (
    new.id,
    coalesce(nullif(trim(v_meta ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    v_student_id,
    v_dept_id,
    (select r.role_id from public.roles r where r.role_name = 'Student')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create or replace function private.handle_auth_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.users set email = lower(new.email) where auth_id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.handle_auth_user_email_change();

-- ---------------------------------------------------------------------
-- Trigger: users guard — only Admins may change role / identity columns
-- ---------------------------------------------------------------------
create or replace function private.users_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if private.is_backend() or private.has_role('Admin') then
    return new;
  end if;
  if new.role_id  is distinct from old.role_id
     or new.auth_id is distinct from old.auth_id
     or new.email   is distinct from old.email
     or new.user_id is distinct from old.user_id then
    raise exception 'Only an administrator can change role, email or account identity.'
      using errcode = 'EW007';
  end if;
  return new;
end;
$$;

create trigger users_guard
  before update on public.users
  for each row execute function private.users_guard();

-- ---------------------------------------------------------------------
-- Trigger: events workflow + venue double booking + venue capacity
-- Nested queries: scalar subquery (venue capacity), NOT EXISTS / EXISTS
-- with an interval-overlap condition (double booking).
-- ---------------------------------------------------------------------
create or replace function private.events_business_rules()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_is_admin  boolean := private.has_role('Admin');
  v_backend   boolean := private.is_backend();
  v_capacity  integer;
  v_clash     record;
begin
  -- 1) Workflow rules for non-admin (organizer) writes ------------------
  if not v_backend and not v_is_admin then
    if tg_op = 'INSERT' then
      new.status := 'Pending';
      new.rejection_reason := null;
      new.created_at := now();
      if new.start_time <= now() then
        raise exception 'Event start time must be in the future.' using errcode = 'EW007';
      end if;
    else
      if new.organizer_id is distinct from old.organizer_id then
        raise exception 'You cannot transfer an event to another organizer.' using errcode = 'EW007';
      end if;
      if new.status in ('Approved', 'Rejected') and new.status is distinct from old.status then
        raise exception 'Only an administrator can approve or reject events.' using errcode = 'EW007';
      end if;
      if old.status in ('Completed', 'Cancelled') and new.status is not distinct from old.status
         and (new.title, new.description, new.category_id, new.club_id, new.venue_id,
              new.start_time, new.end_time, new.registration_deadline, new.max_participants)
             is distinct from
             (old.title, old.description, old.category_id, old.club_id, old.venue_id,
              old.start_time, old.end_time, old.registration_deadline, old.max_participants) then
        raise exception 'Completed or cancelled events can no longer be edited.' using errcode = 'EW008';
      end if;
      -- any content change sends the event back to the approval queue
      if new.status not in ('Cancelled', 'Completed')
         and (new.title, new.description, new.category_id, new.club_id, new.venue_id,
              new.start_time, new.end_time, new.registration_deadline, new.max_participants)
             is distinct from
             (old.title, old.description, old.category_id, old.club_id, old.venue_id,
              old.start_time, old.end_time, old.registration_deadline, old.max_participants) then
        new.status := 'Pending';
        new.rejection_reason := null;
      end if;
    end if;
  end if;

  if new.status <> 'Rejected' then
    new.rejection_reason := null;
  end if;

  -- 2) max_participants may not exceed the venue capacity (scalar subquery)
  v_capacity := (select v.capacity from public.venues v where v.venue_id = new.venue_id);
  if new.max_participants > v_capacity then
    raise exception 'Maximum participants (%) exceeds the venue capacity (%).',
      new.max_participants, v_capacity using errcode = 'EW002';
  end if;

  -- 3) No two Approved events may overlap at the same venue (EXISTS subquery)
  if new.status = 'Approved' and exists (
       select 1
       from public.events e
       where e.venue_id = new.venue_id
         and e.status   = 'Approved'
         and e.event_id <> new.event_id
         and e.start_time < new.end_time
         and new.start_time < e.end_time) then
    select e.title, e.start_time, e.end_time into v_clash
    from public.events e
    where e.venue_id = new.venue_id and e.status = 'Approved'
      and e.event_id <> new.event_id
      and e.start_time < new.end_time and new.start_time < e.end_time
    order by e.start_time limit 1;
    raise exception 'This venue is already booked from % to % for "%".',
      to_char(v_clash.start_time at time zone 'Asia/Dhaka', 'Mon DD, HH12:MI AM'),
      to_char(v_clash.end_time   at time zone 'Asia/Dhaka', 'HH12:MI AM'),
      v_clash.title
      using errcode = 'EW001';
  end if;

  return new;
end;
$$;

create trigger events_business_rules
  before insert or update on public.events
  for each row execute function private.events_business_rules();

-- Backstop for concurrent approvals: exclusion constraint on approved slots.
alter table public.events
  add constraint events_no_venue_overlap
  exclude using gist (venue_id with =, tstzrange(start_time, end_time) with &&)
  where (status = 'Approved');

-- A venue's capacity cannot be reduced below an active event's limit.
create or replace function private.venues_capacity_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.capacity < old.capacity and exists (
       select 1 from public.events e
       where e.venue_id = new.venue_id
         and e.status in ('Pending', 'Approved')
         and e.max_participants > new.capacity) then
    raise exception 'Capacity cannot be lower than the participant limit of an upcoming event at this venue (largest: %).',
      (select max(e.max_participants) from public.events e
        where e.venue_id = new.venue_id and e.status in ('Pending', 'Approved'))
      using errcode = 'EW002';
  end if;
  return new;
end;
$$;

create trigger venues_capacity_guard
  before update of capacity on public.venues
  for each row execute function private.venues_capacity_guard();

-- ---------------------------------------------------------------------
-- Trigger: registrations — event must be Approved, before deadline, not full
-- Nested query: correlated COUNT(*) subquery against max_participants.
-- ---------------------------------------------------------------------
create or replace function private.registrations_business_rules()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_event        public.events%rowtype;
  v_me           bigint := private.current_user_id();
  v_is_admin     boolean := private.has_role('Admin');
  v_is_organizer boolean;
  v_activating   boolean;
begin
  -- lock the event row so concurrent registrations are serialised
  select * into v_event from public.events where event_id = new.event_id for update;

  v_is_organizer := v_event.organizer_id = v_me;

  if tg_op = 'UPDATE' then
    if new.event_id <> old.event_id or new.user_id <> old.user_id then
      raise exception 'A registration cannot be moved to another event or user.' using errcode = 'EW008';
    end if;
    -- students may only cancel / re-activate their own registration
    if not private.is_backend() and not v_is_admin and not v_is_organizer
       and new.attendance_status in ('Attended', 'Absent')
       and new.attendance_status is distinct from old.attendance_status then
      raise exception 'Only the event organizer can mark attendance.' using errcode = 'EW007';
    end if;
    if new.attendance_status in ('Attended', 'Absent') and v_event.start_time > now()
       and not private.is_backend() then
      raise exception 'Attendance can only be marked once the event has started.' using errcode = 'EW008';
    end if;
  end if;

  -- End users always start as 'Registered' (cannot self-insert 'Attended').
  if tg_op = 'INSERT' and not private.is_backend() then
    new.attendance_status := 'Registered';
    new.registered_at := now();
  end if;

  v_activating := new.attendance_status = 'Registered'
                  and (tg_op = 'INSERT' or old.attendance_status = 'Cancelled');

  if v_activating then
    if v_event.status <> 'Approved' then
      raise exception 'Registration is closed: this event is not open (status: %).', v_event.status
        using errcode = 'EW005';
    end if;
    if now() > v_event.registration_deadline then
      raise exception 'Registration deadline has passed (%).',
        to_char(v_event.registration_deadline at time zone 'Asia/Dhaka', 'Mon DD, YYYY HH12:MI AM')
        using errcode = 'EW004';
    end if;
    if (select count(*)
        from public.registrations r
        where r.event_id = new.event_id
          and r.attendance_status <> 'Cancelled'
          and r.registration_id <> coalesce(new.registration_id, -1)) >= v_event.max_participants then
      raise exception 'Event is full: all % seats have been taken.', v_event.max_participants
        using errcode = 'EW003';
    end if;
    if tg_op = 'UPDATE' then
      new.registered_at := now();
    end if;
  end if;

  return new;
end;
$$;

create trigger registrations_business_rules
  before insert or update on public.registrations
  for each row execute function private.registrations_business_rules();

-- ---------------------------------------------------------------------
-- Trigger: feedback only from students who ATTENDED (EXISTS subquery)
-- ---------------------------------------------------------------------
create or replace function private.feedback_requires_attendance()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
       select 1
       from public.registrations r
       where r.event_id = new.event_id
         and r.user_id  = new.user_id
         and r.attendance_status = 'Attended') then
    raise exception 'You can only give feedback for events you attended.' using errcode = 'EW006';
  end if;
  if tg_op = 'UPDATE' and (new.event_id <> old.event_id or new.user_id <> old.user_id) then
    raise exception 'Feedback cannot be moved to another event or user.' using errcode = 'EW008';
  end if;
  if tg_op = 'UPDATE' then
    new.submitted_at := now();
  end if;
  return new;
end;
$$;

create trigger feedback_requires_attendance
  before insert or update on public.feedback
  for each row execute function private.feedback_requires_attendance();

-- ---------------------------------------------------------------------
-- Trigger: announcements — posted_by is always the caller (non-backend)
-- ---------------------------------------------------------------------
create or replace function private.announcements_set_author()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_backend() then
    if tg_op = 'INSERT' then
      new.posted_by := private.current_user_id();
      new.posted_at := now();
    elsif new.posted_by is distinct from old.posted_by then
      raise exception 'The author of an announcement cannot be changed.' using errcode = 'EW007';
    end if;
  end if;
  return new;
end;
$$;

create trigger announcements_set_author
  before insert or update on public.announcements
  for each row execute function private.announcements_set_author();
