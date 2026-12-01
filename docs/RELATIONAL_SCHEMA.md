# Relational schema

This document is generated from the live database (`information_schema`, `pg_constraint` and `pg_indexes`). The migrations that create the schema are:
- `supabase/migrations/20261130000001_schema.sql`: tables, keys, CHECK constraints and indexes
- `…000002_auth_helpers_triggers.sql`: the exclusion constraint and the triggers

## Relation schemas (underlined = primary key, * = foreign key)

- roles(<u>role_id</u>, role_name)
- departments(<u>dept_id</u>, dept_code, dept_name)
- users(<u>user_id</u>, auth_id, full_name, email, student_id, phone, dept_id\*, role_id\*, created_at)
- clubs(<u>club_id</u>, club_name, description, advisor_name, founded_on)
- club_members(<u>club_id\*</u>, <u>user_id\*</u>, position, joined_on)
- venues(<u>venue_id</u>, venue_name, building, room_no, capacity)
- event_categories(<u>category_id</u>, category_name)
- events(<u>event_id</u>, title, description, category_id\*, club_id\*, venue_id\*, organizer_id\*, start_time, end_time, registration_deadline, max_participants, status, rejection_reason, created_at)
- registrations(<u>registration_id</u>, event_id\*, user_id\*, registered_at, attendance_status)
- feedback(<u>feedback_id</u>, event_id\*, user_id\*, rating, comment, submitted_at)
- announcements(<u>announcement_id</u>, event_id\*, posted_by\*, title, message, posted_at)

Candidate (alternate) keys enforced with `UNIQUE`:
- `roles.role_name`
- `departments.dept_code` and `departments.dept_name`
- `users.auth_id`, `users.email` and `users.student_id`
- `clubs.club_name`
- `venues(building, room_no)`
- `event_categories.category_name`
- `registrations(event_id, user_id)`
- `feedback(event_id, user_id)`

## Foreign keys and ON DELETE rules

| Child.column | → Parent | ON DELETE | Reason |
|---|---|---|---|
| users.auth_id | auth.users.id | CASCADE | Deleting a login removes its profile |
| users.dept_id | departments | SET NULL | A person's record outlives a deleted department |
| users.role_id | roles | RESTRICT | A role that is in use cannot be removed |
| club_members.club_id | clubs | CASCADE | Memberships belong to the club |
| club_members.user_id | users | CASCADE | Memberships belong to the user |
| events.category_id | event_categories | RESTRICT | A category that is in use cannot be deleted |
| events.club_id | clubs | SET NULL | The event's history is kept as a university event |
| events.venue_id | venues | RESTRICT | A booked venue cannot be deleted |
| events.organizer_id | users | RESTRICT | An organizer must hand over their events before deletion |
| registrations.event_id / user_id | events / users | CASCADE | Association rows have no meaning without both parents |
| feedback.event_id / user_id | events / users | CASCADE | Same as above |
| announcements.event_id | events | CASCADE | Event notices are removed with the event (NULL = campus-wide notice) |
| announcements.posted_by | users | CASCADE | The author's notices are removed with the author |

## Schema diagram

```mermaid
flowchart LR
  roles -->|role_id| users
  departments -->|dept_id| users
  users -->|user_id| club_members
  clubs -->|club_id| club_members
  users -->|organizer_id| events
  clubs -->|club_id| events
  venues -->|venue_id| events
  event_categories -->|category_id| events
  events -->|event_id| registrations
  users -->|user_id| registrations
  events -->|event_id| feedback
  users -->|user_id| feedback
  events -->|event_id| announcements
  users -->|posted_by| announcements
```

A DBML version you can paste into dbdiagram.io is in [`schema.dbml`](./schema.dbml).

## Business-rule triggers (PL/pgSQL)

| Trigger | Table | Rule |
|---|---|---|
| `events_business_rules` | events | Blocks venue double booking (EXISTS overlap) and `max_participants` above venue capacity (scalar subquery). Sends organizer edits back to Pending. |
| `events_no_venue_overlap` (EXCLUDE) | events | Backstop for concurrent approvals at the same venue |
| `registrations_business_rules` | registrations | Event must be Approved, before its deadline and not full (COUNT subquery) |
| `feedback_requires_attendance` | feedback | Feedback is allowed only if an `Attended` registration EXISTS |
| `venues_capacity_guard` | venues | Capacity cannot drop below the limit of an upcoming event |
| `users_guard` | users | Only an Admin can change role, email or identity |
| `announcements_set_author` | announcements | `posted_by` is always the caller |
| `on_auth_user_created` | auth.users | Creates the `public.users` profile (as Student) |

The proof tests are in `supabase/tests/business_rules_test.sql`. It runs 13 cases, every case PASSES, and the transaction rolls back.

## Tables, columns and constraints

### `announcements`

| Column | Type | Null | Default |
|---|---|---|---|
| `announcement_id` | bigint | NOT NULL |  |
| `event_id` | bigint | NULL |  |
| `posted_by` | bigint | NOT NULL |  |
| `title` | text | NOT NULL |  |
| `message` | text | NOT NULL |  |
| `posted_at` | timestamp with time zone | NOT NULL | `now()` |

**Constraints**

- **CHECK** `announcements_message_check`: `CHECK (((length(TRIM(BOTH FROM message)) >= 3) AND (length(TRIM(BOTH FROM message)) <= 4000)))`
- **CHECK** `announcements_title_check`: `CHECK (((length(TRIM(BOTH FROM title)) >= 3) AND (length(TRIM(BOTH FROM title)) <= 160)))`
- **FK** `announcements_event_id_fkey`: `FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE`
- **FK** `announcements_posted_by_fkey`: `FOREIGN KEY (posted_by) REFERENCES users(user_id) ON DELETE CASCADE`
- **PK** `announcements_pkey`: `PRIMARY KEY (announcement_id)`

**Indexes**: `announcements_event_id_idx` (event_id), `announcements_posted_at_idx` (posted_at DESC), `announcements_posted_by_idx` (posted_by)

### `club_members`

| Column | Type | Null | Default |
|---|---|---|---|
| `club_id` | integer | NOT NULL |  |
| `user_id` | bigint | NOT NULL |  |
| `position` | text | NOT NULL | `'Member'::text` |
| `joined_on` | date | NOT NULL | `CURRENT_DATE` |

**Constraints**

- **CHECK** `club_members_position_check`: `CHECK (("position" = ANY (ARRAY['President'::text, 'Vice President'::text, 'General Secretary'::text, 'Treasurer'::text, 'Executive'::text, 'Member'::text])))`
- **FK** `club_members_club_id_fkey`: `FOREIGN KEY (club_id) REFERENCES clubs(club_id) ON DELETE CASCADE`
- **FK** `club_members_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE`
- **PK** `club_members_pkey`: `PRIMARY KEY (club_id, user_id)`

**Indexes**: `club_members_user_id_idx` (user_id)

### `clubs`

| Column | Type | Null | Default |
|---|---|---|---|
| `club_id` | integer | NOT NULL |  |
| `club_name` | text | NOT NULL |  |
| `description` | text | NULL |  |
| `advisor_name` | text | NULL |  |
| `founded_on` | date | NULL |  |

**Constraints**

- **CHECK** `clubs_club_name_check`: `CHECK (((length(TRIM(BOTH FROM club_name)) >= 2) AND (length(TRIM(BOTH FROM club_name)) <= 120)))`
- **CHECK** `clubs_founded_on_check`: `CHECK ((founded_on >= '1996-01-01'::date))`
- **PK** `clubs_pkey`: `PRIMARY KEY (club_id)`
- **UNIQUE** `clubs_club_name_key`: `UNIQUE (club_name)`

### `departments`

| Column | Type | Null | Default |
|---|---|---|---|
| `dept_id` | integer | NOT NULL |  |
| `dept_code` | text | NOT NULL |  |
| `dept_name` | text | NOT NULL |  |

**Constraints**

- **CHECK** `departments_dept_code_check`: `CHECK ((dept_code ~ '^[A-Z]{2,6}$'::text))`
- **CHECK** `departments_dept_name_check`: `CHECK (((length(TRIM(BOTH FROM dept_name)) >= 2) AND (length(TRIM(BOTH FROM dept_name)) <= 120)))`
- **PK** `departments_pkey`: `PRIMARY KEY (dept_id)`
- **UNIQUE** `departments_dept_code_key`: `UNIQUE (dept_code)`
- **UNIQUE** `departments_dept_name_key`: `UNIQUE (dept_name)`

### `event_categories`

| Column | Type | Null | Default |
|---|---|---|---|
| `category_id` | smallint | NOT NULL |  |
| `category_name` | text | NOT NULL |  |

**Constraints**

- **CHECK** `event_categories_category_name_check`: `CHECK (((length(TRIM(BOTH FROM category_name)) >= 2) AND (length(TRIM(BOTH FROM category_name)) <= 60)))`
- **PK** `event_categories_pkey`: `PRIMARY KEY (category_id)`
- **UNIQUE** `event_categories_category_name_key`: `UNIQUE (category_name)`

### `events`

| Column | Type | Null | Default |
|---|---|---|---|
| `event_id` | bigint | NOT NULL |  |
| `title` | text | NOT NULL |  |
| `description` | text | NULL |  |
| `category_id` | smallint | NOT NULL |  |
| `club_id` | integer | NULL |  |
| `venue_id` | integer | NOT NULL |  |
| `organizer_id` | bigint | NOT NULL |  |
| `start_time` | timestamp with time zone | NOT NULL |  |
| `end_time` | timestamp with time zone | NOT NULL |  |
| `registration_deadline` | timestamp with time zone | NOT NULL |  |
| `max_participants` | integer | NOT NULL |  |
| `status` | text | NOT NULL | `'Pending'::text` |
| `rejection_reason` | text | NULL |  |
| `created_at` | timestamp with time zone | NOT NULL | `now()` |

**Constraints**

- **CHECK** `events_deadline_before_start`: `CHECK ((registration_deadline <= start_time))`
- **CHECK** `events_end_after_start`: `CHECK ((end_time > start_time))`
- **CHECK** `events_max_participants_check`: `CHECK ((max_participants > 0))`
- **CHECK** `events_rejection_reason`: `CHECK (((status <> 'Rejected'::text) OR (rejection_reason IS NOT NULL)))`
- **CHECK** `events_status_check`: `CHECK ((status = ANY (ARRAY['Pending'::text, 'Approved'::text, 'Rejected'::text, 'Cancelled'::text, 'Completed'::text])))`
- **CHECK** `events_title_check`: `CHECK (((length(TRIM(BOTH FROM title)) >= 3) AND (length(TRIM(BOTH FROM title)) <= 160)))`
- **FK** `events_category_id_fkey`: `FOREIGN KEY (category_id) REFERENCES event_categories(category_id) ON DELETE RESTRICT`
- **FK** `events_club_id_fkey`: `FOREIGN KEY (club_id) REFERENCES clubs(club_id) ON DELETE SET NULL`
- **FK** `events_organizer_id_fkey`: `FOREIGN KEY (organizer_id) REFERENCES users(user_id) ON DELETE RESTRICT`
- **FK** `events_venue_id_fkey`: `FOREIGN KEY (venue_id) REFERENCES venues(venue_id) ON DELETE RESTRICT`
- **PK** `events_pkey`: `PRIMARY KEY (event_id)`
- **EXCLUDE** `events_no_venue_overlap`: `EXCLUDE USING gist (venue_id WITH =, tstzrange(start_time, end_time) WITH &&) WHERE ((status = 'Approved'::text))`

**Indexes**: `events_category_id_idx` (category_id), `events_club_id_idx` (club_id), `events_organizer_id_idx` (organizer_id), `events_status_start_idx` (status, start_time), `events_venue_id_idx` (venue_id), `events_venue_time_idx` (venue_id, start_time, end_time)

### `feedback`

| Column | Type | Null | Default |
|---|---|---|---|
| `feedback_id` | bigint | NOT NULL |  |
| `event_id` | bigint | NOT NULL |  |
| `user_id` | bigint | NOT NULL |  |
| `rating` | smallint | NOT NULL |  |
| `comment` | text | NULL |  |
| `submitted_at` | timestamp with time zone | NOT NULL | `now()` |

**Constraints**

- **CHECK** `feedback_comment_check`: `CHECK (((comment IS NULL) OR (length(comment) <= 1000)))`
- **CHECK** `feedback_rating_check`: `CHECK (((rating >= 1) AND (rating <= 5)))`
- **FK** `feedback_event_id_fkey`: `FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE`
- **FK** `feedback_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE`
- **PK** `feedback_pkey`: `PRIMARY KEY (feedback_id)`
- **UNIQUE** `feedback_event_user_key`: `UNIQUE (event_id, user_id)`

**Indexes**: `feedback_user_id_idx` (user_id)

### `registrations`

| Column | Type | Null | Default |
|---|---|---|---|
| `registration_id` | bigint | NOT NULL |  |
| `event_id` | bigint | NOT NULL |  |
| `user_id` | bigint | NOT NULL |  |
| `registered_at` | timestamp with time zone | NOT NULL | `now()` |
| `attendance_status` | text | NOT NULL | `'Registered'::text` |

**Constraints**

- **CHECK** `registrations_attendance_status_check`: `CHECK ((attendance_status = ANY (ARRAY['Registered'::text, 'Attended'::text, 'Absent'::text, 'Cancelled'::text])))`
- **FK** `registrations_event_id_fkey`: `FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE`
- **FK** `registrations_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE`
- **PK** `registrations_pkey`: `PRIMARY KEY (registration_id)`
- **UNIQUE** `registrations_event_user_key`: `UNIQUE (event_id, user_id)`

**Indexes**: `registrations_event_status_idx` (event_id, attendance_status), `registrations_user_id_idx` (user_id)

### `roles`

| Column | Type | Null | Default |
|---|---|---|---|
| `role_id` | smallint | NOT NULL |  |
| `role_name` | text | NOT NULL |  |

**Constraints**

- **CHECK** `roles_role_name_check`: `CHECK ((role_name = ANY (ARRAY['Admin'::text, 'Organizer'::text, 'Student'::text])))`
- **PK** `roles_pkey`: `PRIMARY KEY (role_id)`
- **UNIQUE** `roles_role_name_key`: `UNIQUE (role_name)`

### `users`

| Column | Type | Null | Default |
|---|---|---|---|
| `user_id` | bigint | NOT NULL |  |
| `auth_id` | uuid | NOT NULL |  |
| `full_name` | text | NOT NULL |  |
| `email` | text | NOT NULL |  |
| `student_id` | text | NULL |  |
| `phone` | text | NULL |  |
| `dept_id` | integer | NULL |  |
| `role_id` | smallint | NOT NULL |  |
| `created_at` | timestamp with time zone | NOT NULL | `now()` |

**Constraints**

- **CHECK** `users_email_check`: `CHECK ((email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text))`
- **CHECK** `users_full_name_check`: `CHECK (((length(TRIM(BOTH FROM full_name)) >= 2) AND (length(TRIM(BOTH FROM full_name)) <= 120)))`
- **CHECK** `users_phone_check`: `CHECK ((phone ~ '^\+?[0-9][0-9 -]{6,19}$'::text))`
- **CHECK** `users_student_id_check`: `CHECK ((student_id ~ '^[0-9]{4}-[1-3]-[0-9]{2}-[0-9]{3}$'::text))`
- **FK** `users_auth_id_fkey`: `FOREIGN KEY (auth_id) REFERENCES auth.users(id) ON DELETE CASCADE`
- **FK** `users_dept_id_fkey`: `FOREIGN KEY (dept_id) REFERENCES departments(dept_id) ON DELETE SET NULL`
- **FK** `users_role_id_fkey`: `FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE RESTRICT`
- **PK** `users_pkey`: `PRIMARY KEY (user_id)`
- **UNIQUE** `users_auth_id_key`: `UNIQUE (auth_id)`
- **UNIQUE** `users_email_key`: `UNIQUE (email)`
- **UNIQUE** `users_student_id_key`: `UNIQUE (student_id)`

**Indexes**: `users_dept_id_idx` (dept_id), `users_role_id_idx` (role_id)

### `venues`

| Column | Type | Null | Default |
|---|---|---|---|
| `venue_id` | integer | NOT NULL |  |
| `venue_name` | text | NOT NULL |  |
| `building` | text | NOT NULL |  |
| `room_no` | text | NOT NULL |  |
| `capacity` | integer | NOT NULL |  |

**Constraints**

- **CHECK** `venues_capacity_check`: `CHECK ((capacity > 0))`
- **CHECK** `venues_venue_name_check`: `CHECK (((length(TRIM(BOTH FROM venue_name)) >= 2) AND (length(TRIM(BOTH FROM venue_name)) <= 120)))`
- **PK** `venues_pkey`: `PRIMARY KEY (venue_id)`
- **UNIQUE** `venues_building_room_no_key`: `UNIQUE (building, room_no)`
