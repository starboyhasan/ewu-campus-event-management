-- =====================================================================
-- Migration 4: NESTED-QUERY functions (RPC) and views
-- ---------------------------------------------------------------------
-- Every feature query below lives in SQL; the Next.js app only calls
-- supabase.rpc('<name>', params) or selects from a view.
--
-- Security model
--   * Default: SECURITY INVOKER -> the caller's Row Level Security applies.
--   * Four queries need UNIVERSITY-WIDE aggregates that RLS hides from the
--     caller (a student cannot see other students' registrations, so a
--     "seats remaining" count would be wrong). Those are implemented as
--     SECURITY DEFINER functions in the NON-exposed `private` schema, with an
--     explicit role gate, and only return public or aggregate columns. The
--     callable API entry point in `public` stays SECURITY INVOKER.
--     (Q01, Q08, Q09, Q10 — documented in docs/DECISIONS.md D-07.)
-- Friendly parameter errors use SQLSTATE EW009.
-- =====================================================================

-- =====================================================================
-- Q01  Approved upcoming events with seats remaining  (Student › Browse)
-- Subquery type: CORRELATED SCALAR SUBQUERY in the SELECT list and WHERE
--   (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.event_id)
-- =====================================================================
create or replace function private.q01_available_events(
  p_search        text        default null,
  p_category_id   integer     default null,
  p_club_id       integer     default null,
  p_venue_id      integer     default null,
  p_from          timestamptz default null,
  p_to            timestamptz default null,
  p_only_available boolean    default false
)
returns table (
  event_id bigint, title text, description text,
  category_id smallint, category_name text,
  club_id integer, club_name text,
  venue_id integer, venue_name text, building text, room_no text,
  start_time timestamptz, end_time timestamptz, registration_deadline timestamptz,
  max_participants integer, registered_count bigint, seats_remaining bigint
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Please sign in to browse events.' using errcode = 'EW009';
  end if;
  if p_from is not null and p_to is not null and p_to < p_from then
    raise exception 'The "to" date must be after the "from" date.' using errcode = 'EW009';
  end if;

  return query
  select e.event_id, e.title, e.description,
         c.category_id, c.category_name,
         cl.club_id, cl.club_name,
         v.venue_id, v.venue_name, v.building, v.room_no,
         e.start_time, e.end_time, e.registration_deadline,
         e.max_participants,
         (select count(*)
            from public.registrations r
           where r.event_id = e.event_id                -- correlated reference
             and r.attendance_status <> 'Cancelled')    as registered_count,
         e.max_participants -
         (select count(*)
            from public.registrations r
           where r.event_id = e.event_id
             and r.attendance_status <> 'Cancelled')    as seats_remaining
  from public.events e
  join public.event_categories c on c.category_id = e.category_id
  join public.venues v           on v.venue_id    = e.venue_id
  left join public.clubs cl      on cl.club_id    = e.club_id
  where e.status = 'Approved'
    and e.start_time > now()
    and (p_search is null or e.title ilike '%' || p_search || '%'
                          or e.description ilike '%' || p_search || '%')
    and (p_category_id is null or e.category_id = p_category_id)
    and (p_club_id     is null or e.club_id     = p_club_id)
    and (p_venue_id    is null or e.venue_id    = p_venue_id)
    and (p_from is null or e.start_time >= p_from)
    and (p_to   is null or e.start_time <= p_to)
    and (not coalesce(p_only_available, false)
         or e.max_participants > (select count(*)
                                    from public.registrations r
                                   where r.event_id = e.event_id
                                     and r.attendance_status <> 'Cancelled'))
  order by e.start_time;
end;
$$;

create or replace function public.get_available_events(
  p_search text default null, p_category_id integer default null,
  p_club_id integer default null, p_venue_id integer default null,
  p_from timestamptz default null, p_to timestamptz default null,
  p_only_available boolean default false
)
returns table (
  event_id bigint, title text, description text,
  category_id smallint, category_name text,
  club_id integer, club_name text,
  venue_id integer, venue_name text, building text, room_no text,
  start_time timestamptz, end_time timestamptz, registration_deadline timestamptz,
  max_participants integer, registered_count bigint, seats_remaining bigint
)
language sql stable security invoker set search_path = ''
as $$
  select * from private.q01_available_events(
    nullif(trim(p_search), ''), p_category_id, p_club_id, p_venue_id, p_from, p_to, p_only_available)
$$;

-- =====================================================================
-- Q02  Recommended events  (Student › Dashboard)
-- Categories the student has ATTENDED before, excluding events they are
-- already registered for.
-- Subquery types: IN (subquery)  +  NOT EXISTS (correlated)
-- =====================================================================
create or replace function public.get_recommended_events(p_limit integer default 6)
returns table (
  event_id bigint, title text, category_name text, club_name text,
  venue_name text, start_time timestamptz, end_time timestamptz,
  registration_deadline timestamptz, max_participants integer
)
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_me bigint := private.current_user_id();
begin
  if v_me is null then
    raise exception 'Please sign in to see recommendations.' using errcode = 'EW009';
  end if;
  if p_limit is null or p_limit not between 1 and 50 then
    raise exception 'Limit must be between 1 and 50.' using errcode = 'EW009';
  end if;

  return query
  select e.event_id, e.title, c.category_name, cl.club_name, v.venue_name,
         e.start_time, e.end_time, e.registration_deadline, e.max_participants
  from public.events e
  join public.event_categories c on c.category_id = e.category_id
  join public.venues v on v.venue_id = e.venue_id
  left join public.clubs cl on cl.club_id = e.club_id
  where e.status = 'Approved'
    and e.start_time > now()
    and e.registration_deadline > now()
    and e.category_id in (                       -- IN (subquery)
          select pe.category_id
          from public.registrations r
          join public.events pe on pe.event_id = r.event_id
          where r.user_id = v_me
            and r.attendance_status = 'Attended')
    and not exists (                             -- NOT EXISTS (correlated)
          select 1
          from public.registrations r2
          where r2.event_id = e.event_id
            and r2.user_id  = v_me)
  order by e.start_time
  limit p_limit;
end;
$$;

-- =====================================================================
-- Q03  Venues free for a time slot  (Organizer › Event form / Venue finder)
-- Subquery type: NOT EXISTS with an interval-overlap condition
-- =====================================================================
create or replace function public.get_free_venues(
  p_start timestamptz,
  p_end   timestamptz,
  p_min_capacity integer default 1,
  p_exclude_event_id bigint default null
)
returns table (venue_id integer, venue_name text, building text, room_no text, capacity integer)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if p_start is null or p_end is null then
    raise exception 'Choose both a start and an end time.' using errcode = 'EW009';
  end if;
  if p_end <= p_start then
    raise exception 'End time must be after the start time.' using errcode = 'EW009';
  end if;
  if coalesce(p_min_capacity, 1) < 1 then
    raise exception 'Minimum capacity must be at least 1.' using errcode = 'EW009';
  end if;

  return query
  select v.venue_id, v.venue_name, v.building, v.room_no, v.capacity
  from public.venues v
  where v.capacity >= coalesce(p_min_capacity, 1)
    and not exists (
          select 1
          from public.events e
          where e.venue_id = v.venue_id
            and e.status   = 'Approved'
            and e.event_id is distinct from p_exclude_event_id
            and e.start_time < p_end          -- overlap test:
            and p_start      < e.end_time)    -- [s1,e1) ∩ [s2,e2) ≠ ∅
  order by v.capacity, v.venue_name;
end;
$$;

-- =====================================================================
-- Q04  Events more popular than average  (Admin › Reports)
-- Subquery types: DERIVED TABLE in FROM  +  HAVING … > (SELECT AVG(...) FROM (subquery))
-- =====================================================================
create or replace function public.get_popular_events()
returns table (
  event_id bigint, title text, category_name text, status text,
  registration_count bigint, university_average numeric
)
language sql stable security invoker set search_path = ''
as $$
  select ev.event_id, ev.title, c.category_name, ev.status,
         ev.registration_count,
         (select round(avg(t.cnt), 2)
            from (select count(*) as cnt
                    from public.registrations r
                   where r.attendance_status <> 'Cancelled'
                   group by r.event_id) t)            as university_average
  from (                                               -- derived table in FROM
        select e.event_id, e.title, e.category_id, e.status,
               count(r.registration_id) as registration_count
        from public.events e
        join public.registrations r
          on r.event_id = e.event_id and r.attendance_status <> 'Cancelled'
        group by e.event_id, e.title, e.category_id, e.status
        having count(r.registration_id) > (           -- subquery in HAVING
                 select avg(per_event.cnt)
                 from (select count(*) as cnt         -- nested derived table
                         from public.registrations r2
                        where r2.attendance_status <> 'Cancelled'
                        group by r2.event_id) per_event)
       ) ev
  join public.event_categories c on c.category_id = ev.category_id
  order by ev.registration_count desc, ev.title
$$;

-- =====================================================================
-- Q05  Top-rated event in each category  (Admin › Reports)
-- Subquery type: CORRELATED subquery comparing with the per-category MAX
-- =====================================================================
create or replace function public.get_top_rated_per_category()
returns table (
  category_name text, event_id bigint, title text,
  avg_rating numeric, feedback_count bigint
)
language sql stable security invoker set search_path = ''
as $$
  select c.category_name, e.event_id, e.title,
         round(avg(f.rating), 2) as avg_rating,
         count(*)                as feedback_count
  from public.events e
  join public.event_categories c on c.category_id = e.category_id
  join public.feedback f on f.event_id = e.event_id
  group by c.category_name, e.category_id, e.event_id, e.title
  having avg(f.rating) = (
           select max(x.avg_r)                         -- per-category MAX
           from (select avg(f2.rating) as avg_r
                   from public.events e2
                   join public.feedback f2 on f2.event_id = e2.event_id
                  where e2.category_id = e.category_id -- correlated to outer row
                  group by e2.event_id) x)
  order by c.category_name, e.title
$$;

-- =====================================================================
-- Q06  Attended but no feedback yet
--      (Organizer › Feedback page for one event; Student › Pending feedback)
-- Subquery types: EXISTS  +  NOT EXISTS
-- =====================================================================
create or replace function public.get_attendees_without_feedback(p_event_id bigint)
returns table (user_id bigint, full_name text, student_id text, email text, dept_code text)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if p_event_id is null then
    raise exception 'Choose an event.' using errcode = 'EW009';
  end if;
  if not exists (select 1 from public.events e where e.event_id = p_event_id) then
    raise exception 'Event not found or you do not have access to it.' using errcode = 'EW009';
  end if;

  return query
  select u.user_id, u.full_name, u.student_id, u.email, d.dept_code
  from public.users u
  left join public.departments d on d.dept_id = u.dept_id
  where exists (
          select 1 from public.registrations r
          where r.user_id = u.user_id
            and r.event_id = p_event_id
            and r.attendance_status = 'Attended')
    and not exists (
          select 1 from public.feedback f
          where f.user_id = u.user_id
            and f.event_id = p_event_id)
  order by u.full_name;
end;
$$;

create or replace function public.get_my_pending_feedback()
returns table (event_id bigint, title text, category_name text, start_time timestamptz, venue_name text)
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_me bigint := private.current_user_id();
begin
  if v_me is null then
    raise exception 'Please sign in.' using errcode = 'EW009';
  end if;
  return query
  select e.event_id, e.title, c.category_name, e.start_time, v.venue_name
  from public.events e
  join public.event_categories c on c.category_id = e.category_id
  join public.venues v on v.venue_id = e.venue_id
  where exists (
          select 1 from public.registrations r
          where r.event_id = e.event_id
            and r.user_id = v_me
            and r.attendance_status = 'Attended')
    and not exists (
          select 1 from public.feedback f
          where f.event_id = e.event_id
            and f.user_id = v_me)
  order by e.start_time desc;
end;
$$;

-- =====================================================================
-- Q07  Clubs with NO approved events in a semester  (Admin › Reports)
-- Subquery type: NOT IN (subquery)
-- Default window = current EWU semester
--   Spring: Jan–Apr · Summer: May–Aug · Fall: Sep–Dec
-- =====================================================================
create or replace function public.get_inactive_clubs(
  p_from date default null,
  p_to   date default null
)
returns table (club_id integer, club_name text, advisor_name text, member_count bigint,
               semester_from date, semester_to date)
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_month int  := extract(month from v_today);
  v_from  date := coalesce(p_from, make_date(extract(year from v_today)::int,
                    case when v_month <= 4 then 1 when v_month <= 8 then 5 else 9 end, 1));
  v_to    date := coalesce(p_to, (v_from + interval '4 months' - interval '1 day')::date);
begin
  if v_to < v_from then
    raise exception 'Semester end must be after its start.' using errcode = 'EW009';
  end if;

  return query
  select cl.club_id, cl.club_name, cl.advisor_name,
         (select count(*) from public.club_members m where m.club_id = cl.club_id) as member_count,
         v_from, v_to
  from public.clubs cl
  where cl.club_id not in (                     -- NOT IN (subquery)
          select e.club_id
          from public.events e
          where e.club_id is not null            -- NULL-safe NOT IN
            and e.status in ('Approved', 'Completed')
            and e.start_time >= v_from
            and e.start_time <  v_to + 1)
  order by cl.club_name;
end;
$$;

-- =====================================================================
-- Q08  Events rated above the overall average rating
--      (Admin › Reports, Organizer › Reports)
-- Subquery type: SCALAR SUBQUERY in WHERE/HAVING
-- SECURITY DEFINER (private): the overall average must include every
-- event's feedback, which RLS hides from organizers. Returns aggregates only.
-- =====================================================================
create or replace function private.q08_events_above_average_rating()
returns table (event_id bigint, title text, organizer_name text, avg_rating numeric,
               feedback_count bigint, overall_average numeric, is_mine boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me bigint := private.current_user_id();
begin
  if not (private.has_role('Admin') or private.has_role('Organizer')) then
    raise exception 'This report is available to admins and organizers only.' using errcode = 'EW007';
  end if;

  return query
  select e.event_id, e.title, u.full_name,
         round(avg(f.rating), 2), count(*),
         (select round(avg(f0.rating), 2) from public.feedback f0),
         e.organizer_id = v_me
  from public.events e
  join public.feedback f on f.event_id = e.event_id
  join public.users u    on u.user_id  = e.organizer_id
  group by e.event_id, e.title, u.full_name, e.organizer_id
  having avg(f.rating) > (select avg(f1.rating) from public.feedback f1)  -- scalar subquery
  order by avg(f.rating) desc, e.title;
end;
$$;

create or replace function public.get_events_above_average_rating()
returns table (event_id bigint, title text, organizer_name text, avg_rating numeric,
               feedback_count bigint, overall_average numeric, is_mine boolean)
language sql stable security invoker set search_path = ''
as $$ select * from private.q08_events_above_average_rating() $$;

-- Variant that uses the scalar subquery literally in WHERE (row-level filter):
-- individual feedback entries scoring above the overall average.
create or replace function public.get_feedback_above_average(p_event_id bigint default null)
returns table (feedback_id bigint, event_title text, student_name text, rating smallint,
               comment text, submitted_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select f.feedback_id, e.title, u.full_name, f.rating, f.comment, f.submitted_at
  from public.feedback f
  join public.events e on e.event_id = f.event_id
  join public.users  u on u.user_id  = f.user_id
  where f.rating > (select avg(f2.rating) from public.feedback f2)   -- scalar subquery in WHERE
    and (p_event_id is null or f.event_id = p_event_id)
  order by f.submitted_at desc
$$;

-- =====================================================================
-- Q09  Students who attended EVERY completed event of a club
--      (Organizer › "Most loyal members")
-- Subquery type: RELATIONAL DIVISION — double NOT EXISTS
--   "there is no event of the club that the student did NOT attend"
-- SECURITY DEFINER (private): attendance at other organizers' events of the
-- same club is hidden by RLS. Gate: Admin, or an Organizer who organises an
-- event of that club or holds an officer position in it.
-- =====================================================================
create or replace function private.q09_loyal_club_members(p_club_id integer)
returns table (user_id bigint, full_name text, student_id text, dept_code text,
               events_attended bigint, club_event_total bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me bigint := private.current_user_id();
begin
  if p_club_id is null or not exists (select 1 from public.clubs c where c.club_id = p_club_id) then
    raise exception 'Choose a valid club.' using errcode = 'EW009';
  end if;
  if not (private.has_role('Admin')
          or (private.has_role('Organizer')
              and (exists (select 1 from public.events e
                           where e.club_id = p_club_id and e.organizer_id = v_me)
                   or exists (select 1 from public.club_members m
                              where m.club_id = p_club_id and m.user_id = v_me
                                and m.position <> 'Member')))) then
    raise exception 'You can only analyse clubs you organise events for.' using errcode = 'EW007';
  end if;

  return query
  select u.user_id, u.full_name, u.student_id, d.dept_code,
         (select count(*) from public.registrations r
           join public.events e on e.event_id = r.event_id
          where r.user_id = u.user_id and e.club_id = p_club_id
            and r.attendance_status = 'Attended'),
         (select count(*) from public.events e
          where e.club_id = p_club_id and e.status = 'Completed')
  from public.users u
  join public.roles ro on ro.role_id = u.role_id and ro.role_name = 'Student'
  left join public.departments d on d.dept_id = u.dept_id
  where exists (select 1 from public.events e0               -- club has ≥1 completed event
                where e0.club_id = p_club_id and e0.status = 'Completed')
    and not exists (                                         -- no club event …
          select 1
          from public.events e
          where e.club_id = p_club_id
            and e.status = 'Completed'
            and not exists (                                 -- … that the student missed
                  select 1
                  from public.registrations r
                  where r.event_id = e.event_id
                    and r.user_id  = u.user_id
                    and r.attendance_status = 'Attended'))
  order by u.full_name;
end;
$$;

create or replace function public.get_loyal_club_members(p_club_id integer)
returns table (user_id bigint, full_name text, student_id text, dept_code text,
               events_attended bigint, club_event_total bigint)
language sql stable security invoker set search_path = ''
as $$ select * from private.q09_loyal_club_members(p_club_id) $$;

-- =====================================================================
-- Q10  Events with more registrations than ALL / ANY events of a category
--      (Organizer › Reports, Admin › Reports)
-- Subquery types: > ALL (subquery)  and  > ANY (subquery)
-- SECURITY DEFINER (private): registration counts of every event are needed;
-- only Approved/Completed (public) events and their counts are returned.
-- =====================================================================
create or replace function private.q10_compare_registrations(p_category_id integer, p_mode text)
returns table (event_id bigint, title text, category_name text, registration_count bigint, compared_with text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_mode text := upper(coalesce(p_mode, 'ALL'));
begin
  if (select auth.uid()) is null or not (private.has_role('Admin') or private.has_role('Organizer')) then
    raise exception 'This report is available to admins and organizers only.' using errcode = 'EW007';
  end if;
  if v_mode not in ('ALL', 'ANY') then
    raise exception 'Mode must be ALL or ANY.' using errcode = 'EW009';
  end if;
  if p_category_id is null
     or not exists (select 1 from public.event_categories c where c.category_id = p_category_id) then
    raise exception 'Choose a valid category.' using errcode = 'EW009';
  end if;

  if v_mode = 'ALL' then
    return query
    select e.event_id, e.title, c.category_name,
           (select count(*) from public.registrations r
             where r.event_id = e.event_id and r.attendance_status <> 'Cancelled'),
           'ALL'::text
    from public.events e
    join public.event_categories c on c.category_id = e.category_id
    where e.status in ('Approved', 'Completed')
      and e.category_id <> p_category_id
      and (select count(*) from public.registrations r
            where r.event_id = e.event_id and r.attendance_status <> 'Cancelled')
          > all (select count(r2.registration_id)          -- > ALL
                 from public.events e2
                 left join public.registrations r2
                   on r2.event_id = e2.event_id and r2.attendance_status <> 'Cancelled'
                 where e2.category_id = p_category_id
                   and e2.status in ('Approved', 'Completed')
                 group by e2.event_id)
    order by 4 desc, e.title;
  else
    return query
    select e.event_id, e.title, c.category_name,
           (select count(*) from public.registrations r
             where r.event_id = e.event_id and r.attendance_status <> 'Cancelled'),
           'ANY'::text
    from public.events e
    join public.event_categories c on c.category_id = e.category_id
    where e.status in ('Approved', 'Completed')
      and e.category_id <> p_category_id
      and (select count(*) from public.registrations r
            where r.event_id = e.event_id and r.attendance_status <> 'Cancelled')
          > any (select count(r2.registration_id)          -- > ANY
                 from public.events e2
                 left join public.registrations r2
                   on r2.event_id = e2.event_id and r2.attendance_status <> 'Cancelled'
                 where e2.category_id = p_category_id
                   and e2.status in ('Approved', 'Completed')
                 group by e2.event_id)
    order by 4 desc, e.title;
  end if;
end;
$$;

create or replace function public.compare_event_registrations(p_category_id integer, p_mode text default 'ALL')
returns table (event_id bigint, title text, category_name text, registration_count bigint, compared_with text)
language sql stable security invoker set search_path = ''
as $$ select * from private.q10_compare_registrations(p_category_id, p_mode) $$;

-- =====================================================================
-- Q11  Admin dashboard KPIs in ONE query  (Admin › Dashboard)
-- Subquery type: multiple SCALAR SUBQUERIES in the SELECT list
-- =====================================================================
create or replace function public.get_admin_kpis()
returns table (
  total_users bigint, total_students bigint, total_organizers bigint,
  total_events bigint, upcoming_events bigint, total_registrations bigint,
  active_clubs bigint, pending_approvals bigint, avg_rating numeric
)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if not private.has_role('Admin') then
    raise exception 'Only administrators can view university KPIs.' using errcode = 'EW007';
  end if;
  return query
  select
    (select count(*) from public.users),
    (select count(*) from public.users u
      where u.role_id = (select r.role_id from public.roles r where r.role_name = 'Student')),
    (select count(*) from public.users u
      where u.role_id = (select r.role_id from public.roles r where r.role_name = 'Organizer')),
    (select count(*) from public.events),
    (select count(*) from public.events e where e.status = 'Approved' and e.start_time > now()),
    (select count(*) from public.registrations r where r.attendance_status <> 'Cancelled'),
    (select count(*) from public.clubs cl
      where exists (select 1 from public.events e
                    where e.club_id = cl.club_id
                      and e.status in ('Approved', 'Completed')
                      and e.start_time > now() - interval '6 months')),
    (select count(*) from public.events e where e.status = 'Pending'),
    (select round(avg(f.rating), 2) from public.feedback f);
end;
$$;

-- =====================================================================
-- Q12  Department participation ranking  (Admin › Reports)
-- Subquery type: SUBQUERY IN FROM joined with departments + WINDOW functions
-- =====================================================================
create or replace function public.get_department_participation()
returns table (dept_code text, dept_name text, students bigint, registrations bigint,
               attended bigint, participation_rank bigint, share_percent numeric)
language sql stable security invoker set search_path = ''
as $$
  select d.dept_code, d.dept_name,
         coalesce(s.students, 0),
         coalesce(p.registrations, 0),
         coalesce(p.attended, 0),
         dense_rank() over (order by coalesce(p.registrations, 0) desc)       as participation_rank,
         round(100.0 * coalesce(p.registrations, 0)
               / nullif(sum(coalesce(p.registrations, 0)) over (), 0), 1)     as share_percent
  from public.departments d
  left join (                                       -- subquery in FROM
        select u.dept_id,
               count(*)                                              as registrations,
               count(*) filter (where r.attendance_status = 'Attended') as attended
        from public.registrations r
        join public.users u on u.user_id = r.user_id
        where r.attendance_status <> 'Cancelled'
        group by u.dept_id) p on p.dept_id = d.dept_id
  left join (
        select u.dept_id, count(*) as students
        from public.users u
        where u.student_id is not null
        group by u.dept_id) s on s.dept_id = d.dept_id
  order by participation_rank, d.dept_code
$$;

-- =====================================================================
-- Q13  Organizer performance: organizers whose average attendance rate is
--      above the university average  (Admin › Reports)
-- Subquery type: NESTED AGGREGATE SUBQUERY in HAVING
-- =====================================================================
create or replace function public.get_top_organizers()
returns table (organizer_id bigint, full_name text, events_run bigint,
               avg_attendance_rate numeric, university_avg_rate numeric)
language sql stable security invoker set search_path = ''
as $$
  select u.user_id, u.full_name,
         count(*)                         as events_run,
         round(avg(er.rate) * 100, 1)     as avg_attendance_rate,
         (select round(avg(x.rate) * 100, 1)
            from (select e3.event_id,
                         avg(case when r3.attendance_status = 'Attended' then 1.0 else 0.0 end) as rate
                    from public.events e3
                    join public.registrations r3 on r3.event_id = e3.event_id
                   where e3.status = 'Completed'
                     and r3.attendance_status in ('Attended', 'Absent')
                   group by e3.event_id) x) as university_avg_rate
  from public.users u
  join (select e.organizer_id, e.event_id,
               avg(case when r.attendance_status = 'Attended' then 1.0 else 0.0 end) as rate
          from public.events e
          join public.registrations r on r.event_id = e.event_id
         where e.status = 'Completed'
           and r.attendance_status in ('Attended', 'Absent')
         group by e.organizer_id, e.event_id) er on er.organizer_id = u.user_id
  group by u.user_id, u.full_name
  having avg(er.rate) > (                           -- nested aggregate in HAVING
           select avg(per_event.rate)
           from (select avg(case when r2.attendance_status = 'Attended' then 1.0 else 0.0 end) as rate
                   from public.events e2
                   join public.registrations r2 on r2.event_id = e2.event_id
                  where e2.status = 'Completed'
                    and r2.attendance_status in ('Attended', 'Absent')
                  group by e2.event_id) per_event)
  order by avg(er.rate) desc
$$;

-- =====================================================================
-- Q14  Organizer's own events with live statistics  (Organizer › Dashboard)
-- Subquery type: CORRELATED SCALAR SUBQUERIES (counts and average rating)
-- =====================================================================
create or replace function public.get_my_event_stats()
returns table (event_id bigint, title text, status text, start_time timestamptz,
               registration_deadline timestamptz, max_participants integer,
               registered bigint, attended bigint, avg_rating numeric, feedback_count bigint)
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_me bigint := private.current_user_id();
begin
  if v_me is null then
    raise exception 'Please sign in.' using errcode = 'EW009';
  end if;
  return query
  select e.event_id, e.title, e.status, e.start_time, e.registration_deadline, e.max_participants,
         (select count(*) from public.registrations r
           where r.event_id = e.event_id and r.attendance_status <> 'Cancelled'),
         (select count(*) from public.registrations r
           where r.event_id = e.event_id and r.attendance_status = 'Attended'),
         (select round(avg(f.rating), 2) from public.feedback f where f.event_id = e.event_id),
         (select count(*) from public.feedback f where f.event_id = e.event_id)
  from public.events e
  where e.organizer_id = v_me
  order by e.start_time desc;
end;
$$;

-- =====================================================================
-- Q15  Venue clash check for the approval queue  (Admin › Approvals)
-- Subquery type: EXISTS (correlated) — flags pending events that would
-- collide with an already-approved booking.
-- =====================================================================
create or replace function public.get_pending_events_with_conflicts()
returns table (event_id bigint, title text, organizer_name text, club_name text,
               category_name text, venue_name text, start_time timestamptz, end_time timestamptz,
               max_participants integer, created_at timestamptz, has_conflict boolean,
               conflicting_title text)
language sql stable security invoker set search_path = ''
as $$
  select e.event_id, e.title, u.full_name, cl.club_name, c.category_name, v.venue_name,
         e.start_time, e.end_time, e.max_participants, e.created_at,
         exists (select 1 from public.events a
                  where a.venue_id = e.venue_id and a.status = 'Approved'
                    and a.start_time < e.end_time and e.start_time < a.end_time) as has_conflict,
         (select a.title from public.events a
           where a.venue_id = e.venue_id and a.status = 'Approved'
             and a.start_time < e.end_time and e.start_time < a.end_time
           order by a.start_time limit 1)                                         as conflicting_title
  from public.events e
  join public.users u on u.user_id = e.organizer_id
  join public.event_categories c on c.category_id = e.category_id
  join public.venues v on v.venue_id = e.venue_id
  left join public.clubs cl on cl.club_id = e.club_id
  where e.status = 'Pending'
  order by e.start_time
$$;

-- =====================================================================
-- Chart views (security_invoker = true -> caller's RLS applies)
-- =====================================================================
create or replace view public.v_events_per_category
with (security_invoker = true) as
  select c.category_id, c.category_name,
         (select count(*) from public.events e where e.category_id = c.category_id) as event_count
  from public.event_categories c;

create or replace view public.v_registrations_per_month
with (security_invoker = true) as
  select m.month,
         to_char(m.month, 'Mon YYYY') as month_label,
         m.registrations
  from (select date_trunc('month', r.registered_at at time zone 'Asia/Dhaka')::date as month,
               count(*) as registrations
          from public.registrations r
         group by 1) m
  order by m.month;

-- =====================================================================
-- SQL Query Lab support: return the LIVE source of a whitelisted function
-- straight from the system catalog (pg_get_functiondef).
-- =====================================================================
create or replace function public.get_query_source(p_function text)
returns text
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_impl text;
  v_oid  oid;
begin
  if p_function not in (
       'get_available_events', 'get_recommended_events', 'get_free_venues',
       'get_popular_events', 'get_top_rated_per_category', 'get_attendees_without_feedback',
       'get_my_pending_feedback', 'get_inactive_clubs', 'get_events_above_average_rating',
       'get_feedback_above_average', 'get_loyal_club_members', 'compare_event_registrations',
       'get_admin_kpis', 'get_department_participation', 'get_top_organizers',
       'get_my_event_stats', 'get_pending_events_with_conflicts') then
    raise exception 'Unknown query.' using errcode = 'EW009';
  end if;
  -- prefer the private implementation when a public wrapper delegates to it
  v_impl := case p_function
              when 'get_available_events'            then 'private.q01_available_events'
              when 'get_events_above_average_rating' then 'private.q08_events_above_average_rating'
              when 'get_loyal_club_members'          then 'private.q09_loyal_club_members'
              when 'compare_event_registrations'     then 'private.q10_compare_registrations'
              else 'public.' || p_function end;
  select p.oid into v_oid
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname || '.' || p.proname = v_impl
  limit 1;
  return pg_catalog.pg_get_functiondef(v_oid);
end;
$$;

-- =====================================================================
-- Privileges: nothing callable by anonymous visitors
-- =====================================================================
revoke execute on all functions in schema public  from public, anon;
revoke execute on all functions in schema private from public, anon;
grant  execute on all functions in schema public  to authenticated, service_role;
grant  execute on function private.q01_available_events(text, integer, integer, integer, timestamptz, timestamptz, boolean) to authenticated;
grant  execute on function private.q08_events_above_average_rating() to authenticated;
grant  execute on function private.q09_loyal_club_members(integer)   to authenticated;
grant  execute on function private.q10_compare_registrations(integer, text) to authenticated;
grant  execute on function private.current_user_id()   to authenticated, service_role;
grant  execute on function private.current_role_name() to authenticated, service_role;
grant  execute on function private.has_role(text)      to authenticated, service_role;
grant  execute on function private.is_backend()        to authenticated, service_role;
revoke all on public.v_events_per_category, public.v_registrations_per_month from anon;
grant select on public.v_events_per_category, public.v_registrations_per_month to authenticated;
