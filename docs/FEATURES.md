# Features

## Public
- Landing page with the hero, live statistics (number of clubs and venues), and the six next approved events read from the database
- Sign in, with one-click buttons that fill in the demo accounts
- Sign up: always creates a **Student**, with optional student ID (format checked) and department

## Student panel (`/student`)
| Feature | Database work behind it |
|---|---|
| Dashboard: upcoming registrations, number of events attended, events awaiting a rating, recent announcements | Q06b `get_my_pending_feedback` (EXISTS + NOT EXISTS) |
| Recommended events | Q02 `get_recommended_events` (IN + NOT EXISTS) |
| Browse and search approved events; filter by category, club, venue, date range and "seats available" | Q01 `get_available_events` (correlated COUNT subquery) |
| Register / cancel / re-register | `registrations_business_rules` trigger blocks full, past-deadline and non-approved events; UNIQUE blocks double registration |
| My registrations: history, event status, attendance status | RLS restricts rows to the student's own |
| Feedback: create, edit and delete (1–5 stars + comment), only for attended events | `feedback_requires_attendance` trigger (EXISTS) |
| Profile: edit name, phone, department, student ID | `users_guard` trigger stops role and email changes |
| Join and leave clubs | RLS allows inserting yourself as `Member` only |
| Announcements timeline | RLS shows campus-wide notices and those for approved events |
| SQL Query Lab (Q01, Q02, Q06b, Q08b) | live `pg_get_functiondef` source + Run |

## Organizer panel (`/organizer`)
| Feature | Database work behind it |
|---|---|
| Dashboard: my events with registered and attended counts, average rating, upcoming registration deadlines with fill bars | Q14 `get_my_event_stats` (correlated scalar subqueries) |
| My events: create, read, update, delete; cancel; mark completed | Organizer inserts are forced to Pending; edits go back to Pending; delete only when Pending or Rejected |
| Venue availability inside the event form, and a separate Venue finder | Q03 `get_free_venues` (NOT EXISTS overlap) |
| Attendee list: mark present or absent, one at a time or in bulk; CSV export | RLS + server ownership check; trigger allows only the event's organizer |
| Announcements: create, edit and delete for own events | RLS `posted_by` / own events |
| Feedback page: ratings, rating distribution, and who attended but has not rated yet | Q06 `get_attendees_without_feedback` (EXISTS + NOT EXISTS) |
| Reports: most loyal members, above-average events, ALL / ANY comparison | Q09 (double NOT EXISTS), Q08 (scalar subquery), Q10 (> ALL / > ANY) |
| SQL Query Lab | Q01, Q03, Q06, Q08, Q08b, Q09, Q10, Q14 |

## Admin panel (`/admin`)
| Feature | Database work behind it |
|---|---|
| Dashboard KPI cards: users, events, registrations, active clubs, pending approvals, average rating | Q11 `get_admin_kpis` (scalar subqueries in SELECT) |
| Charts: events per category, registrations per month, participation by department, department ranking | Views V1 and V2; Q12 (subquery in FROM + DENSE_RANK) |
| Approval queue with venue-clash warning; approve, or reject with a reason | Q15 (EXISTS); `events_business_rules` + EXCLUDE constraint block double booking |
| Create, read, update and delete: users (with role assignment), departments, clubs, club members, venues, categories, events, announcements | Generic `CrudManager` → server actions → RLS |
| Reports | Q04, Q05, Q07, Q08, Q10, Q12, Q13 |
| SQL Query Lab | every query (Q01–Q15) |

## Shared UI quality
- Data tables with search, sortable columns, filters and pagination
- Add and Edit dialogs validated with zod + react-hook-form; a confirmation dialog before deleting
- Toasts (sonner), loading skeletons (`loading.tsx` in each panel), empty states and an error boundary
- Friendly database errors: custom SQLSTATE `EW001`–`EW009` and constraint-name mapping (`src/lib/errors.ts`). Examples: *"This venue is already booked from Dec 16, 04:00 PM to 08:00 PM for "Victory Day Cultural Programme"."*, *"Event is full: all 5 seats have been taken."*, *"You are already registered for this event."*
- Status badges for event status, attendance and role
- Navy, white and gold academic theme (Fraunces headings, Inter body text); light and dark mode
- Responsive layout: the sidebar becomes a drawer on screens below `lg`
- Accessibility: labelled inputs, `aria-invalid`, `role="alert"` on errors, `aria-current` in navigation, `aria-sort` on table headers, visible focus rings, a keyboard-operable star rating (`role="radiogroup"`)
- Footer on every page: "CSE302 Database Systems — East West University", with a GitHub link
