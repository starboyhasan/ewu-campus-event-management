-- =====================================================================
-- Business-rule trigger tests. Every case MUST raise the expected error.
-- Runs inside a transaction that is rolled back, so data is untouched.
-- Usage: psql "$DATABASE_URL" -f supabase/tests/business_rules_test.sql
--        (or paste into the Supabase SQL editor / MCP execute_sql)
-- Output: one row per test with PASS/FAIL and the error text received.
-- =====================================================================
begin;

-- Results are accumulated in a transaction-local setting so the checks also
-- work after `set local role authenticated` (which cannot write temp tables).
select set_config('test.results', '', true);

create or replace function pg_temp.expect_error(p_test text, p_sql text, p_state text)
returns void language plpgsql as $$
declare
  v_line text;
begin
  begin
    execute p_sql;
    v_line := 'FAIL' || chr(9) || p_test || chr(9) || p_state || chr(9) || 'statement succeeded but should have been rejected';
  exception when others then
    v_line := case when sqlstate = p_state then 'PASS' else 'FAIL (' || sqlstate || ')' end
              || chr(9) || p_test || chr(9) || p_state || chr(9) || sqlerrm;
  end;
  perform set_config('test.results', current_setting('test.results') || v_line || chr(10), true);
end $$;
grant execute on function pg_temp.expect_error(text, text, text) to authenticated;
-- T1 venue double booking: approve a pending event that overlaps an approved one
--    (Spring Musical Auditions 16 Dec 17:00 vs Victory Day Programme 16:00â€“20:00, Main Auditorium)
select pg_temp.expect_error(
  'T1 venue double-booking blocked',
  $q$ update public.events set status = 'Approved'
      where title = 'Spring Musical Auditions' $q$,
  'EW001');

-- T1b same rule on INSERT of a new approved event in the same slot
select pg_temp.expect_error(
  'T1b overlapping approved INSERT blocked',
  $q$ insert into public.events (title, category_id, venue_id, organizer_id, start_time, end_time,
                                registration_deadline, max_participants, status)
      select 'Clash Test', e.category_id, e.venue_id, e.organizer_id,
             e.start_time + interval '30 minutes', e.end_time + interval '1 hour',
             e.start_time - interval '1 day', 10, 'Approved'
      from public.events e where e.title = 'Victory Day Cultural Programme' $q$,
  'EW001');

-- T2 max_participants larger than venue capacity (Lab 630 holds 45)
select pg_temp.expect_error(
  'T2 max_participants > venue capacity blocked',
  $q$ update public.events set max_participants = 500
      where title = 'Intro to Machine Learning with Python' $q$,
  'EW002');

-- T3 registration when the event is FULL (5-seat mentorship already has 5)
select pg_temp.expect_error(
  'T3 over-capacity registration blocked',
  $q$ insert into public.registrations (event_id, user_id)
      select e.event_id, u.user_id from public.events e, public.users u
      where e.title like 'Competitive Programming Mentorship%' and u.email = 'student@ewu.demo' $q$,
  'EW003');

-- T4 registration after the deadline (completed event, deadline long passed)
--    status forced to Approved inside the test so only the deadline rule fires
select pg_temp.expect_error(
  'T4 registration after deadline blocked',
  $q$ with ev as (
        insert into public.events (title, category_id, venue_id, organizer_id, start_time, end_time,
                                   registration_deadline, max_participants, status)
        select 'Deadline Test', 1, v.venue_id, u.user_id,
               now() + interval '2 hours', now() + interval '3 hours', now() - interval '1 hour', 10, 'Approved'
        from public.venues v, public.users u
        where v.venue_name = 'Conference Room 1015' and u.email = 'organizer@ewu.demo'
        returning event_id)
      insert into public.registrations (event_id, user_id)
      select ev.event_id, u.user_id from ev, public.users u where u.email = 'student@ewu.demo' $q$,
  'EW004');

-- T5 registration for an event that is not Approved (Pending)
select pg_temp.expect_error(
  'T5 registration for pending event blocked',
  $q$ insert into public.registrations (event_id, user_id)
      select e.event_id, u.user_id from public.events e, public.users u
      where e.title = 'Cloud Computing with AWS Workshop' and u.email = 'student@ewu.demo' $q$,
  'EW005');

-- T6 feedback without attendance (registered for the hackathon, it has not happened)
select pg_temp.expect_error(
  'T6 feedback without attendance blocked',
  $q$ insert into public.feedback (event_id, user_id, rating, comment)
      select e.event_id, u.user_id, 5, 'Great!' from public.events e, public.users u
      where e.title = 'EWU Hackathon 2026: Smart Dhaka' and u.email = 'student@ewu.demo' $q$,
  'EW006');

-- T7 duplicate registration (UNIQUE(event_id, user_id))
select pg_temp.expect_error(
  'T7 duplicate registration blocked',
  $q$ insert into public.registrations (event_id, user_id)
      select r.event_id, r.user_id from public.registrations r
      join public.events e on e.event_id = r.event_id
      where e.title = 'EWU Hackathon 2026: Smart Dhaka' limit 1 $q$,
  '23505');

-- T8 CHECK constraints: rating outside 1..5, end before start
select pg_temp.expect_error(
  'T8 rating CHECK (1-5) enforced',
  $q$ update public.feedback set rating = 7 where feedback_id = (select min(feedback_id) from public.feedback) $q$,
  '23514');
select pg_temp.expect_error(
  'T9 end_time > start_time CHECK enforced',
  $q$ update public.events set end_time = start_time - interval '1 hour'
      where title = 'Startup Pitch Night' $q$,
  '23514');

-- T10 a student cannot self-promote to Admin (users_guard + RLS), run as student
select set_config('request.jwt.claims',
  json_build_object('sub', (select id::text from auth.users where email = 'student@ewu.demo'),
                    'role', 'authenticated')::text, true);
set local role authenticated;
select pg_temp.expect_error(
  'T10 student cannot change own role',
  $q$ update public.users set role_id = (select role_id from public.roles where role_name = 'Admin')
      where email = 'student@ewu.demo' $q$,
  'EW007');
-- T11 a student cannot create an event (RLS WITH CHECK -> 42501)
select pg_temp.expect_error(
  'T11 student cannot insert events (RLS)',
  $q$ insert into public.events (title, category_id, venue_id, organizer_id, start_time, end_time,
                                registration_deadline, max_participants)
      values ('Sneaky', 1, 1, 8, now() + interval '9 days', now() + interval '9 days 2 hours',
              now() + interval '8 days', 10) $q$,
  '42501');
-- T12 a student cannot read admin KPIs
select pg_temp.expect_error(
  'T12 student cannot run admin KPI query',
  $q$ select * from public.get_admin_kpis() $q$,
  'EW007');
reset role;

select row_number() over () as n,
       split_part(line, chr(9), 1) as outcome,
       split_part(line, chr(9), 2) as test,
       split_part(line, chr(9), 3) as expected_sqlstate,
       split_part(line, chr(9), 4) as message
from regexp_split_to_table(rtrim(current_setting('test.results'), chr(10)), chr(10)) as line;
rollback;
