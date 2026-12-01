# Normalization (1NF → 2NF → 3NF)

## Starting point: one un-normalized "event sheet"

Without a database, a club officer might keep a single spreadsheet like this:

| event_title | category | club | club_advisor | venue | building | room | capacity | organizer | organizer_email | start | end | students (name, ID, dept, attended, rating) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Intra-EWU Programming Contest | Competition | EWU CPC | Dr. M. R. Huq | Computer Lab 630 | Main Campus | 630 | 45 | Tahsin Rahman | organizer@ewu.demo | 12 Sep 10:00 | 14:00 | "Ayesha, 2023-1-60-045, CSE, yes, 5; Rafi, …" |

This sheet has several problems:
- **Repeating groups:** the students column holds a list.
- **Update anomaly:** the club advisor and venue capacity are repeated on every event of that club or venue.
- **Insertion anomaly:** a venue cannot be recorded until it hosts an event.
- **Deletion anomaly:** deleting the last event of a club also loses the club's advisor.

## Step 1: First Normal Form (1NF)

1NF requires atomic values and no repeating groups.

The student list is split into one row per (event, student). This gives the relation

`EventParticipation(event_title, category, club, club_advisor, venue, building, room, capacity, organizer, organizer_email, start, end, student_id, student_name, student_dept, attended, rating, comment)`

with composite key **(event_title, start, student_id)**. Each cell now holds a single value. Times become `timestamptz` and ratings become `smallint`.

The relation is in 1NF but still full of redundancy.

## Step 2: Second Normal Form (2NF)

2NF requires 1NF and no **partial dependency** of a non-key attribute on part of a composite key.

We first introduce a surrogate `event_id`, so the key is **(event_id, user_id)**. The functional dependencies are:

| FD | Type |
|---|---|
| event_id → title, category, club, venue, organizer, start, end, max_participants, status | **partial** (depends only on event_id) |
| user_id → full_name, email, student_id, dept, role | **partial** (depends only on user_id) |
| (event_id, user_id) → registered_at, attendance_status | full |
| (event_id, user_id) → rating, comment, submitted_at | full |

Removing the partial dependencies gives:

- `events(event_id, title, …, club, club_advisor, venue_name, building, room, capacity, category, organizer_id)`
- `users(user_id, full_name, email, student_id, dept_code, dept_name, role_name)`
- `registrations(event_id, user_id, registered_at, attendance_status)`
- `feedback(event_id, user_id, rating, comment, submitted_at)`

**Why registrations and feedback are separate tables:** both are keyed by (event, user), but they have different lifecycles and optionality. A student registers before the event and can only give feedback *after* attending. If they were merged, a registered student who has not rated the event would have NULL rating columns, and it would be harder to enforce "feedback only if attended". Keeping them apart also lets each have its own `UNIQUE(event_id, user_id)`.

## Step 3: Third Normal Form (3NF)

3NF requires 2NF and no **transitive dependency**, where a non-key attribute depends on another non-key attribute.

| Relation | Transitive FD found | Fix |
|---|---|---|
| events | event_id → club → club_advisor, club_description | New table **clubs**(club_id, club_name, advisor_name, …); events keeps `club_id` |
| events | event_id → venue → building, room_no, capacity | New table **venues**(venue_id, …); events keeps `venue_id` |
| events | event_id → category_name | New lookup **event_categories**; events keeps `category_id` |
| users | user_id → dept_code → dept_name | New table **departments**; users keeps `dept_id` |
| users | user_id → role_name | New lookup **roles**; users keeps `role_id` |
| club membership (in users or clubs) | user_id → clubs (a multivalued list) | New junction **club_members**(club_id, user_id, position, joined_on) |
| events | event_id → announcement texts (a list) | New table **announcements**(…, event_id) |

## Final functional dependencies (every determinant is a key → BCNF)

| Table | Functional dependencies | Keys |
|---|---|---|
| roles | role_id → role_name; role_name → role_id | role_id, role_name |
| departments | dept_id → dept_code, dept_name; dept_code → dept_id, dept_name; dept_name → dept_id, dept_code | dept_id, dept_code, dept_name |
| users | user_id → auth_id, full_name, email, student_id, phone, dept_id, role_id, created_at; auth_id → user_id …; email → user_id …; student_id → user_id … (when not null) | user_id, auth_id, email, student_id |
| clubs | club_id → club_name, description, advisor_name, founded_on; club_name → club_id … | club_id, club_name |
| club_members | (club_id, user_id) → position, joined_on | (club_id, user_id) |
| venues | venue_id → venue_name, building, room_no, capacity; (building, room_no) → venue_id … | venue_id, (building, room_no) |
| event_categories | category_id ↔ category_name | category_id, category_name |
| events | event_id → title, description, category_id, club_id, venue_id, organizer_id, start_time, end_time, registration_deadline, max_participants, status, rejection_reason, created_at | event_id |
| registrations | registration_id → event_id, user_id, registered_at, attendance_status; (event_id, user_id) → registration_id … | registration_id, (event_id, user_id) |
| feedback | feedback_id → event_id, user_id, rating, comment, submitted_at; (event_id, user_id) → feedback_id … | feedback_id, (event_id, user_id) |
| announcements | announcement_id → event_id, posted_by, title, message, posted_at | announcement_id |

In every table, the left side of every non-trivial FD is a candidate key. There are no partial and no transitive dependencies, so the schema is in **3NF**; in fact it is also in **BCNF**.

### Points worth defending in the viva

- **`events.status` and `rejection_reason`:** `rejection_reason` depends on the event (event_id), not on `status`. Status only decides whether the reason is required, which is a CHECK constraint, not an FD. So there is no transitive dependency.
- **No derived values are stored.** "Seats remaining", "average rating" and "registered count" are **computed** with nested queries (Q01, Q05, Q14) rather than kept as columns that could drift. Storing them would add update anomalies.
- **`users.role_id` instead of a `role` text column:** this keeps role names in one place (`roles`) and allows `ON DELETE RESTRICT`.
- **Surrogate keys on registrations and feedback** (`registration_id`, `feedback_id`) sit alongside the natural composite key, which is kept as `UNIQUE(event_id, user_id)`. The surrogate gives the API a simple id; the UNIQUE keeps the natural key a candidate key.
- **Why the M:N relationships needed junction tables:** a relational table cannot hold a list in one cell (1NF). A FK on just one side would allow only 1:N. So each M:N (users–clubs, users–events for registration, users–events for feedback) became its own relation, whose key is the pair of FKs. Attributes of the relationship itself (`position`, `joined_on`, `attendance_status`, `rating`) live there because they depend on the **pair**, not on either entity alone.
