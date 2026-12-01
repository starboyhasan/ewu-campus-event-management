# ER diagram

![ER diagram](images/er-diagram.png)

The same model in Mermaid. It renders on GitHub.

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigned to"
    DEPARTMENTS |o--o{ USERS : "belongs to"
    USERS ||--o{ CLUB_MEMBERS : "has membership"
    CLUBS ||--o{ CLUB_MEMBERS : "has member"
    USERS ||--o{ EVENTS : "organizes"
    CLUBS |o--o{ EVENTS : "hosts"
    VENUES ||--o{ EVENTS : "is booked for"
    EVENT_CATEGORIES ||--o{ EVENTS : "classifies"
    USERS ||--o{ REGISTRATIONS : "makes"
    EVENTS ||--o{ REGISTRATIONS : "receives"
    USERS ||--o{ FEEDBACK : "gives"
    EVENTS ||--o{ FEEDBACK : "receives"
    USERS ||--o{ ANNOUNCEMENTS : "posts"
    EVENTS |o--o{ ANNOUNCEMENTS : "is about"

    ROLES {
        smallint role_id PK
        text role_name UK "Admin | Organizer | Student"
    }
    DEPARTMENTS {
        int dept_id PK
        text dept_code UK
        text dept_name UK
    }
    USERS {
        bigint user_id PK
        uuid auth_id UK "FK auth.users"
        text full_name
        text email UK
        text student_id UK "nullable, 2023-1-60-045"
        text phone
        int dept_id FK "nullable"
        smallint role_id FK
        timestamptz created_at
    }
    CLUBS {
        int club_id PK
        text club_name UK
        text description
        text advisor_name
        date founded_on
    }
    CLUB_MEMBERS {
        int club_id PK, FK
        bigint user_id PK, FK
        text position
        date joined_on
    }
    VENUES {
        int venue_id PK
        text venue_name
        text building UK "UNIQUE(building, room_no)"
        text room_no UK
        int capacity "CHECK > 0"
    }
    EVENT_CATEGORIES {
        smallint category_id PK
        text category_name UK
    }
    EVENTS {
        bigint event_id PK
        text title
        text description
        smallint category_id FK
        int club_id FK "nullable"
        int venue_id FK
        bigint organizer_id FK
        timestamptz start_time
        timestamptz end_time "CHECK > start_time"
        timestamptz registration_deadline "CHECK <= start_time"
        int max_participants "CHECK > 0"
        text status "Pending|Approved|Rejected|Cancelled|Completed"
        text rejection_reason
        timestamptz created_at
    }
    REGISTRATIONS {
        bigint registration_id PK
        bigint event_id FK "UNIQUE(event_id, user_id)"
        bigint user_id FK
        timestamptz registered_at
        text attendance_status "Registered|Attended|Absent|Cancelled"
    }
    FEEDBACK {
        bigint feedback_id PK
        bigint event_id FK "UNIQUE(event_id, user_id)"
        bigint user_id FK
        smallint rating "CHECK 1-5"
        text comment
        timestamptz submitted_at
    }
    ANNOUNCEMENTS {
        bigint announcement_id PK
        bigint event_id FK "nullable = campus-wide"
        bigint posted_by FK
        text title
        text message
        timestamptz posted_at
    }
```

## Entities

| Entity | Kind | Description |
|---|---|---|
| ROLES | Strong (lookup) | The three user roles |
| DEPARTMENTS | Strong | EWU academic departments |
| USERS | Strong | Every person with a login; 1:1 with `auth.users` |
| CLUBS | Strong | Student clubs and societies |
| VENUES | Strong | Bookable rooms and halls |
| EVENT_CATEGORIES | Strong (lookup) | Seminar, Workshop, Competition, … |
| EVENTS | Strong | Something that happens at a venue and time |
| CLUB_MEMBERS | Associative entity | Resolves the M:N relationship USERS ↔ CLUBS; carries `position` and `joined_on` |
| REGISTRATIONS | Associative entity | Resolves the M:N relationship USERS ↔ EVENTS ("registers for"); carries `attendance_status` |
| FEEDBACK | Associative entity | Resolves the M:N relationship USERS ↔ EVENTS ("rates"); carries `rating` and `comment` |
| ANNOUNCEMENTS | Strong | A notice posted by a user, optionally about one event |

## Relationships and cardinalities

| # | Relationship | Type | Participation | Implemented by |
|---|---|---|---|---|
| R1 | ROLE *assigned to* USER | **1 : N** | Each user has exactly one role (total); a role may have many users | `users.role_id` NOT NULL FK |
| R2 | DEPARTMENT *has* USER | **1 : N** | A user belongs to 0 or 1 department (partial) | `users.dept_id` nullable FK |
| R3 | USER *is* AUTH ACCOUNT | **1 : 1** | Every profile has exactly one login | `users.auth_id` UNIQUE NOT NULL FK → `auth.users` |
| R4 | USER *is member of* CLUB | **M : N** | Optional on both sides | Junction `club_members` (composite PK) |
| R5 | USER *organizes* EVENT | **1 : N** | Every event has exactly one organizer | `events.organizer_id` NOT NULL FK |
| R6 | CLUB *hosts* EVENT | **1 : N** | An event has 0 or 1 club (university events have none) | `events.club_id` nullable FK |
| R7 | VENUE *is booked for* EVENT | **1 : N** | Every event has exactly one venue; approved bookings cannot overlap | `events.venue_id` NOT NULL FK + trigger + EXCLUDE constraint |
| R8 | CATEGORY *classifies* EVENT | **1 : N** | Every event has exactly one category | `events.category_id` NOT NULL FK |
| R9 | USER *registers for* EVENT | **M : N** | A student registers at most once per event | Junction `registrations`, UNIQUE(event_id, user_id) |
| R10 | USER *gives feedback on* EVENT | **M : N** | At most one feedback per user per event, and only after attending | Junction `feedback`, UNIQUE(event_id, user_id) + EXISTS trigger |
| R11 | USER *posts* ANNOUNCEMENT | **1 : N** | Every announcement has one author | `announcements.posted_by` NOT NULL FK |
| R12 | EVENT *has* ANNOUNCEMENT | **1 : N** | An announcement is about 0 or 1 event (NULL = campus-wide) | `announcements.event_id` nullable FK |

The ER model has no true 1:1 relationship between two application entities. The only 1:1 link is **R3**, between `users` and Supabase's `auth.users`.

### Notation used in the Mermaid diagram

`||` = exactly one · `|o` = zero or one · `o{` = zero or many.
