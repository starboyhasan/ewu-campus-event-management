-- =====================================================================
-- EWU Campus Event Management System — NESTED QUERIES (CSE302)
-- ---------------------------------------------------------------------
-- Generated from the LIVE database catalog with pg_get_functiondef(), so
-- this file is exactly what runs. The same definitions are created by
-- supabase/migrations/20261130000002_auth_helpers_triggers.sql and
-- supabase/migrations/20261130000004_nested_queries.sql.
-- See docs/NESTED_QUERIES.md for the feature -> function -> page map.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Q01  Approved upcoming events with seats remaining
--   Function     : private.q01_available_events()
--   Subquery type: Correlated scalar subquery (SELECT COUNT(*) ... WHERE r.event_id = e.event_id)
--   Used on      : Student › Browse events (public wrapper: get_available_events)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.q01_available_events(p_search text DEFAULT NULL::text, p_category_id integer DEFAULT NULL::integer, p_club_id integer DEFAULT NULL::integer, p_venue_id integer DEFAULT NULL::integer, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_only_available boolean DEFAULT false)
 RETURNS TABLE(event_id bigint, title text, description text, category_id smallint, category_name text, club_id integer, club_name text, venue_id integer, venue_name text, building text, room_no text, start_time timestamp with time zone, end_time timestamp with time zone, registration_deadline timestamp with time zone, max_participants integer, registered_count bigint, seats_remaining bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q02  Recommended events: categories attended before, excluding already-registered
--   Function     : public.get_recommended_events()
--   Subquery type: IN (subquery) + NOT EXISTS (correlated)
--   Used on      : Student › Dashboard
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_recommended_events(p_limit integer DEFAULT 6)
 RETURNS TABLE(event_id bigint, title text, category_name text, club_name text, venue_name text, start_time timestamp with time zone, end_time timestamp with time zone, registration_deadline timestamp with time zone, max_participants integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q03  Venues free for a given time slot
--   Function     : public.get_free_venues()
--   Subquery type: NOT EXISTS with interval-overlap condition
--   Used on      : Organizer › New/Edit event form, Venue finder
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_free_venues(p_start timestamp with time zone, p_end timestamp with time zone, p_min_capacity integer DEFAULT 1, p_exclude_event_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(venue_id integer, venue_name text, building text, room_no text, capacity integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q04  Events more popular than average
--   Function     : public.get_popular_events()
--   Subquery type: Derived table in FROM + HAVING … > (SELECT AVG(...) FROM (subquery))
--   Used on      : Admin › Reports
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_popular_events()
 RETURNS TABLE(event_id bigint, title text, category_name text, status text, registration_count bigint, university_average numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q05  Top-rated event in each category
--   Function     : public.get_top_rated_per_category()
--   Subquery type: Correlated subquery comparing with the per-category MAX
--   Used on      : Admin › Reports
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_top_rated_per_category()
 RETURNS TABLE(category_name text, event_id bigint, title text, avg_rating numeric, feedback_count bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q06  Students who attended an event but have not left feedback
--   Function     : public.get_attendees_without_feedback()
--   Subquery type: EXISTS + NOT EXISTS
--   Used on      : Organizer › Feedback
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_attendees_without_feedback(p_event_id bigint)
 RETURNS TABLE(user_id bigint, full_name text, student_id text, email text, dept_code text)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q06b  Events I attended but have not rated
--   Function     : public.get_my_pending_feedback()
--   Subquery type: EXISTS + NOT EXISTS
--   Used on      : Student › Dashboard, My feedback
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_pending_feedback()
 RETURNS TABLE(event_id bigint, title text, category_name text, start_time timestamp with time zone, venue_name text)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q07  Clubs with no approved events this semester
--   Function     : public.get_inactive_clubs()
--   Subquery type: NOT IN (subquery) (NULL-safe) + scalar subquery in SELECT
--   Used on      : Admin › Reports
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_inactive_clubs(p_from date DEFAULT NULL::date, p_to date DEFAULT NULL::date)
 RETURNS TABLE(club_id integer, club_name text, advisor_name text, member_count bigint, semester_from date, semester_to date)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q08  Events rated above the overall average rating
--   Function     : private.q08_events_above_average_rating()
--   Subquery type: Scalar subquery in HAVING (WHERE on groups)
--   Used on      : Admin › Reports, Organizer › Reports (wrapper: get_events_above_average_rating)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.q08_events_above_average_rating()
 RETURNS TABLE(event_id bigint, title text, organizer_name text, avg_rating numeric, feedback_count bigint, overall_average numeric, is_mine boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q08b  Feedback rows rated above the overall average
--   Function     : public.get_feedback_above_average()
--   Subquery type: Scalar subquery in WHERE
--   Used on      : Student/Organizer/Admin › SQL Query Lab
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_feedback_above_average(p_event_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(feedback_id bigint, event_title text, student_name text, rating smallint, comment text, submitted_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select f.feedback_id, e.title, u.full_name, f.rating, f.comment, f.submitted_at
  from public.feedback f
  join public.events e on e.event_id = f.event_id
  join public.users  u on u.user_id  = f.user_id
  where f.rating > (select avg(f2.rating) from public.feedback f2)   -- scalar subquery in WHERE
    and (p_event_id is null or f.event_id = p_event_id)
  order by f.submitted_at desc
$function$;

-- ---------------------------------------------------------------------
-- Q09  Students who attended EVERY completed event of a club
--   Function     : private.q09_loyal_club_members()
--   Subquery type: Relational division: double NOT EXISTS
--   Used on      : Organizer › Reports (wrapper: get_loyal_club_members)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.q09_loyal_club_members(p_club_id integer)
 RETURNS TABLE(user_id bigint, full_name text, student_id text, dept_code text, events_attended bigint, club_event_total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q10  Events with more registrations than ALL / ANY events of a category
--   Function     : private.q10_compare_registrations()
--   Subquery type: > ALL (subquery) and > ANY (subquery)
--   Used on      : Organizer › Reports, Admin › Reports (wrapper: compare_event_registrations)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.q10_compare_registrations(p_category_id integer, p_mode text)
 RETURNS TABLE(event_id bigint, title text, category_name text, registration_count bigint, compared_with text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q11  Admin dashboard KPIs in a single query
--   Function     : public.get_admin_kpis()
--   Subquery type: Multiple scalar subqueries in the SELECT list
--   Used on      : Admin › Dashboard
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_kpis()
 RETURNS TABLE(total_users bigint, total_students bigint, total_organizers bigint, total_events bigint, upcoming_events bigint, total_registrations bigint, active_clubs bigint, pending_approvals bigint, avg_rating numeric)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q12  Department participation ranking
--   Function     : public.get_department_participation()
--   Subquery type: Subquery in FROM joined with departments + window function (DENSE_RANK, SUM OVER)
--   Used on      : Admin › Dashboard, Reports
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_department_participation()
 RETURNS TABLE(dept_code text, dept_name text, students bigint, registrations bigint, attended bigint, participation_rank bigint, share_percent numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q13  Organizers above the university average attendance rate
--   Function     : public.get_top_organizers()
--   Subquery type: Nested aggregate subquery in HAVING + derived table
--   Used on      : Admin › Reports
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_top_organizers()
 RETURNS TABLE(organizer_id bigint, full_name text, events_run bigint, avg_attendance_rate numeric, university_avg_rate numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q14  Organizer's events with live statistics
--   Function     : public.get_my_event_stats()
--   Subquery type: Correlated scalar subqueries
--   Used on      : Organizer › Dashboard
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_event_stats()
 RETURNS TABLE(event_id bigint, title text, status text, start_time timestamp with time zone, registration_deadline timestamp with time zone, max_participants integer, registered bigint, attended bigint, avg_rating numeric, feedback_count bigint)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- Q15  Approval queue with venue-clash flag
--   Function     : public.get_pending_events_with_conflicts()
--   Subquery type: EXISTS (correlated) + correlated scalar subquery
--   Used on      : Admin › Approval queue
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_pending_events_with_conflicts()
 RETURNS TABLE(event_id bigint, title text, organizer_name text, club_name text, category_name text, venue_name text, start_time timestamp with time zone, end_time timestamp with time zone, max_participants integer, created_at timestamp with time zone, has_conflict boolean, conflicting_title text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- T1  Trigger: venue double booking + capacity <= venue capacity + organizer workflow
--   Function     : private.events_business_rules()
--   Subquery type: EXISTS overlap subquery, scalar subquery
--   Used on      : BEFORE INSERT/UPDATE on events
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.events_business_rules()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- T2  Trigger: event must be Approved, before deadline, not full
--   Function     : private.registrations_business_rules()
--   Subquery type: Correlated COUNT(*) scalar subquery
--   Used on      : BEFORE INSERT/UPDATE on registrations
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.registrations_business_rules()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- T3  Trigger: feedback only after attendance
--   Function     : private.feedback_requires_attendance()
--   Subquery type: EXISTS subquery
--   Used on      : BEFORE INSERT/UPDATE on feedback
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.feedback_requires_attendance()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- T4  Trigger: venue capacity cannot drop below an upcoming event's limit
--   Function     : private.venues_capacity_guard()
--   Subquery type: EXISTS + scalar MAX subquery
--   Used on      : BEFORE UPDATE OF capacity on venues
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.venues_capacity_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- ---------------------------------------------------------------------
-- VIEW public.v_events_per_category  (security_invoker = true)
--   Subquery type: Correlated scalar subquery in SELECT
--   Used on      : Admin › Dashboard charts
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_events_per_category WITH (security_invoker = true) AS
SELECT category_id,
    category_name,
    ( SELECT count(*) AS count
           FROM events e
          WHERE (e.category_id = c.category_id)) AS event_count
   FROM event_categories c;

-- ---------------------------------------------------------------------
-- VIEW public.v_registrations_per_month  (security_invoker = true)
--   Subquery type: Derived table in FROM
--   Used on      : Admin › Dashboard charts
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_registrations_per_month WITH (security_invoker = true) AS
SELECT month,
    to_char((month)::timestamp with time zone, 'Mon YYYY'::text) AS month_label,
    registrations
   FROM ( SELECT (date_trunc('month'::text, (r.registered_at AT TIME ZONE 'Asia/Dhaka'::text)))::date AS month,
            count(*) AS registrations
           FROM registrations r
          GROUP BY ((date_trunc('month'::text, (r.registered_at AT TIME ZONE 'Asia/Dhaka'::text)))::date)) m
  ORDER BY month;

