# Nested queries — CSE302

All feature logic runs in **PostgreSQL**. The Next.js app only calls `supabase.rpc('<function>')` or selects from a view. It never filters or aggregates these results in JavaScript.

- Source: `supabase/migrations/20261130000004_nested_queries.sql` (functions and views) and `…000002_auth_helpers_triggers.sql` (triggers)
- All definitions in one file: [`nested-queries.sql`](./nested-queries.sql), exported from the live catalog with `pg_get_functiondef`
- Live demo: the **SQL Query Lab** page in each panel (`/admin/queries`, `/organizer/queries`, `/student/queries`). Each query shows its SQL source, a plain-English explanation and subquery-type badges, has input fields for its parameters, and a **Run** button that shows live results.

## 1. Feature → function → subquery type → page

| # | Feature | SQL function / view | Subquery type | UI page |
|---|---|---|---|---|
| Q01 | Approved upcoming events with seats remaining | `get_available_events()` → `private.q01_available_events` | **Correlated scalar subquery** `(SELECT COUNT(*) … WHERE r.event_id = e.event_id)` in SELECT and WHERE | Student › Browse events |
| Q02 | Recommended events | `get_recommended_events(p_limit)` | **IN (subquery)** + **NOT EXISTS** | Student › Dashboard |
| Q03 | Venues free for a time slot | `get_free_venues(p_start, p_end, p_min_capacity, p_exclude_event_id)` | **NOT EXISTS** with an overlap condition | Organizer › Event form, Venue finder |
| Q04 | Events more popular than average | `get_popular_events()` | **Derived table in FROM** + **subquery in HAVING** `> (SELECT AVG(cnt) FROM (subquery))` | Admin › Reports |
| Q05 | Top-rated event in each category | `get_top_rated_per_category()` | **Correlated subquery** comparing with the per-category `MAX` | Admin › Reports |
| Q06 | Attended but no feedback (one event) | `get_attendees_without_feedback(p_event_id)` | **EXISTS** + **NOT EXISTS** | Organizer › Feedback |
| Q06b | My pending feedback | `get_my_pending_feedback()` | **EXISTS** + **NOT EXISTS** | Student › Dashboard, My feedback |
| Q07 | Clubs with no approved events this semester | `get_inactive_clubs(p_from, p_to)` | **NOT IN (subquery)** (NULL-safe) + scalar subquery in SELECT | Admin › Reports |
| Q08 | Events rated above the overall average | `get_events_above_average_rating()` → `private.q08_…` | **Scalar subquery** in HAVING | Admin › Reports, Organizer › Reports |
| Q08b | Feedback above the average | `get_feedback_above_average(p_event_id)` | **Scalar subquery in WHERE** | SQL Query Lab (all roles) |
| Q09 | Students who attended **every** event of a club | `get_loyal_club_members(p_club_id)` → `private.q09_…` | **Relational division: double NOT EXISTS** | Organizer › Reports ("most loyal members") |
| Q10 | More registrations than ALL / ANY events of a category | `compare_event_registrations(p_category_id, p_mode)` → `private.q10_…` | **`> ALL (subquery)`** and **`> ANY (subquery)`** | Organizer › Reports, Admin › Reports |
| Q11 | Admin dashboard KPIs in one query | `get_admin_kpis()` | **Multiple scalar subqueries in SELECT** | Admin › Dashboard |
| Q12 | Department participation ranking | `get_department_participation()` | **Subquery in FROM** joined with `departments` + **window function** (`DENSE_RANK`, `SUM() OVER`) | Admin › Dashboard and Reports |
| Q13 | Organizers above the university attendance rate | `get_top_organizers()` | **Nested aggregate subquery in HAVING** | Admin › Reports |
| Q14 | Organizer's events with live counts and rating | `get_my_event_stats()` | Correlated scalar subqueries | Organizer › Dashboard |
| Q15 | Approval queue with venue-clash flag | `get_pending_events_with_conflicts()` | **EXISTS** (correlated) + correlated scalar subquery | Admin › Approval queue |
| V1 | Events per category chart | view `v_events_per_category` | Correlated scalar subquery in SELECT | Admin › Dashboard |
| V2 | Registrations per month chart | view `v_registrations_per_month` | Derived table in FROM | Admin › Dashboard |
| T1 | Venue double-booking and capacity rules | trigger `private.events_business_rules` | **EXISTS** overlap subquery; **scalar subquery** for venue capacity | Any event insert or update |
| T2 | Full / deadline / not-approved registration | trigger `private.registrations_business_rules` | Correlated **COUNT(\*) scalar subquery** | Student › Register |
| T3 | Feedback only after attendance | trigger `private.feedback_requires_attendance` | **EXISTS** | Student › My feedback |
| T4 | Venue capacity cannot drop below an upcoming event's limit | trigger `private.venues_capacity_guard` | EXISTS + scalar MAX subquery | Admin › Venues |

### Required subquery types: coverage check

| Required type | Where |
|---|---|
| Correlated scalar subquery | Q01, Q14, Q15, V1, T2 |
| `IN (subquery)` | Q02 |
| `NOT IN (subquery)` | Q07 |
| `EXISTS` | Q06, Q06b, Q15, T1, T3 |
| `NOT EXISTS` | Q02, Q03, Q06, Q06b, Q09 |
| Derived table in `FROM` | Q04, Q05, Q12, Q13, V2 |
| Subquery in `HAVING` | Q04, Q05, Q08, Q13 |
| Scalar subquery in `SELECT` | Q01, Q07, Q11, Q14 |
| Scalar subquery in `WHERE` | Q08b, Q01 |
| `> ALL (subquery)` | Q10 (mode ALL) |
| `> ANY (subquery)` | Q10 (mode ANY) |
| Relational division (double `NOT EXISTS`) | Q09 |
| Subqueries inside PL/pgSQL | T1–T4 |

**Proof that each query works:** `e2e/query-lab.spec.ts` opens the Query Lab as each role, checks that every query card shows `CREATE OR REPLACE FUNCTION …`, presses **Run**, and asserts that **at least one result row** comes back on the seed data. It passes both locally and on the live deployment.

## 2. Correlated vs non-correlated subqueries

A **non-correlated** subquery does not depend on the outer query. PostgreSQL can evaluate it **once** and reuse the result.

```sql
-- Q08b: the average is computed once, then compared with every row
SELECT f.feedback_id, f.rating
FROM   feedback f
WHERE  f.rating > (SELECT AVG(f2.rating) FROM feedback f2);   -- non-correlated
```

A **correlated** subquery refers to a column of the **outer** row (`e.event_id` below). Conceptually it is evaluated **once per outer row**; the planner may turn it into a join or semi-join.

```sql
-- Q01: seats remaining are computed separately for each event row
SELECT e.title,
       e.max_participants -
       (SELECT COUNT(*) FROM registrations r
         WHERE r.event_id = e.event_id                       -- ← outer reference
           AND r.attendance_status <> 'Cancelled') AS seats_remaining
FROM events e
WHERE e.status = 'Approved' AND e.start_time > now();
```

More examples from this project:

| Kind | Example | Why |
|---|---|---|
| Correlated | Q05 `HAVING AVG(f.rating) = (SELECT MAX(x.avg_r) FROM (…) x WHERE e2.category_id = e.category_id …)` | The MAX must be taken within the **same category** as the outer event |
| Correlated | Q02 `NOT EXISTS (SELECT 1 FROM registrations r2 WHERE r2.event_id = e.event_id AND r2.user_id = me)` | Checks each candidate event against my registrations |
| Correlated | Q09 inner `NOT EXISTS (… r.event_id = e.event_id AND r.user_id = u.user_id …)` | Depends on **both** outer levels (student and event) |
| Non-correlated | Q04 `HAVING COUNT(*) > (SELECT AVG(cnt) FROM (SELECT COUNT(*) cnt … GROUP BY event_id) t)` | One university-wide average |
| Non-correlated | Q07 `club_id NOT IN (SELECT e.club_id FROM events e WHERE … AND e.club_id IS NOT NULL)` | One list of active clubs. `IS NOT NULL` prevents the NOT IN / NULL trap |
| Non-correlated | Q10 `> ALL (SELECT COUNT(…) FROM events e2 … WHERE e2.category_id = p_category_id GROUP BY e2.event_id)` | One list of counts for the chosen category |

### Relational division (Q09)

"Students who attended **every** completed event of club C" is written as: *there is no event of C that the student did **not** attend.*

```sql
SELECT u.*
FROM users u
WHERE NOT EXISTS (                         -- no club event …
        SELECT 1 FROM events e
        WHERE e.club_id = :club AND e.status = 'Completed'
          AND NOT EXISTS (                 -- … that this student missed
                SELECT 1 FROM registrations r
                WHERE r.event_id = e.event_id
                  AND r.user_id  = u.user_id
                  AND r.attendance_status = 'Attended'));
```

On the seed data, for the EWU Computer Programming Club (4 completed events), this returns Ayesha Siddiqua, Rafi Ahmed and Sakib Al Rahman.

### `> ALL` vs `> ANY` (Q10)

- `x > ALL (S)` is true when `x` is greater than **every** value in S (that is, greater than `MAX(S)`).
- `x > ANY (S)` is true when `x` is greater than **at least one** value in S (that is, greater than `MIN(S)`).

With category *Career Fair* (its two events have 15 and 12 registrations), `> ALL` returns the 13 events with more than 15 registrations, and `> ANY` returns the 16 events with more than 12.

## 3. Security of the RPC functions

- **All public functions** are `SECURITY INVOKER` with `SET search_path = ''`. They run as the signed-in user, so **RLS applies**.
- **Four** functions (Q01, Q08, Q09, Q10) need university-wide counts that RLS correctly hides from a student or organizer. Their body is a `SECURITY DEFINER` function in the **non-exposed** `private` schema. That function **checks the caller's role itself** and returns only public or aggregate columns. Reasoning: DECISIONS.md D-07.
- Every function **validates its parameters** and raises SQLSTATE `EW009` with a readable message (for example "End time must be after the start time.").
- `EXECUTE` is revoked from `anon`. Only `authenticated` can call the functions.
