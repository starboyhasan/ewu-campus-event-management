# Screenshots

All images in `docs/screenshots/` are captured by Playwright from the running app with the seed data:

```bash
npx playwright test --project=screenshots
```

✅ = captured

| ✓ | File | Suggested figure caption |
|---|---|---|
| ✅ | `01-landing.png` | Fig. 1: Public landing page with featured upcoming events |
| ✅ | `02-login.png` | Fig. 2: Sign-in page with demo-account shortcuts |
| ✅ | `03-signup.png` | Fig. 3: Student sign-up form (new accounts are always Students) |
| ✅ | `10-admin-dashboard.png` | Fig. 4: Admin dashboard. KPI cards from one query of scalar subqueries; charts from views and a windowed subquery |
| ✅ | `11-admin-approval-queue.png` | Fig. 5: Event approval queue with venue-clash detection (EXISTS) |
| ✅ | `12-admin-events.png` | Fig. 6: Admin event management: search, filter, sort, pagination |
| ✅ | `13-admin-users.png` | Fig. 7: User management with role assignment |
| ✅ | `14-admin-venues.png` | Fig. 8: Venue CRUD |
| ✅ | `15-admin-clubs.png` | Fig. 9: Club CRUD |
| ✅ | `16-admin-club-members.png` | Fig. 10: Club members, the M:N junction table with a composite key |
| ✅ | `17-admin-reports.png` | Fig. 11: Admin reports built on nested queries |
| ✅ | `18-admin-query-lab.png` | Fig. 12: SQL Query Lab, Admin panel |
| ✅ | `19-query-lab-relational-division.png` | Fig. 13: Relational division (double NOT EXISTS) run live in the Query Lab |
| ✅ | `20-organizer-dashboard.png` | Fig. 14: Organizer dashboard (correlated scalar subqueries) |
| ✅ | `21-organizer-events.png` | Fig. 15: Organizer's own events |
| ✅ | `22-organizer-event-form.png` | Fig. 16: Event create/edit form with validation |
| ✅ | `27-organizer-free-venues.png` | Fig. 17: Free-venue lookup inside the event form (NOT EXISTS) |
| ✅ | `23-organizer-venue-finder.png` | Fig. 18: Venue finder |
| ✅ | `24-organizer-feedback.png` | Fig. 19: Feedback, plus attendees who have not rated yet (EXISTS + NOT EXISTS) |
| ✅ | `25-organizer-reports.png` | Fig. 20: Organizer reports: loyal members, > ALL / > ANY |
| ✅ | `26-organizer-query-lab.png` | Fig. 21: SQL Query Lab, Organizer panel |
| ✅ | `30-student-dashboard.png` | Fig. 22: Student dashboard with recommendations (IN + NOT EXISTS) |
| ✅ | `31-student-browse.png` | Fig. 23: Browsing events, with seats remaining from a correlated subquery |
| ✅ | `32-student-registrations.png` | Fig. 24: My registrations and attendance history |
| ✅ | `33-student-feedback.png` | Fig. 25: Student feedback CRUD |
| ✅ | `34-student-clubs.png` | Fig. 26: Joining and leaving clubs |
| ✅ | `35-student-profile.png` | Fig. 27: Profile editing |
| ✅ | `36-student-query-lab.png` | Fig. 28: SQL Query Lab, Student panel |
| ✅ | `40-validation-errors.png` | Fig. 29: Client-side validation (zod + react-hook-form) |
| ✅ | `41-event-full-error.png` | Fig. 30: Friendly database error when an event is full (trigger EW003) |
| ✅ | `42-mobile-student-dashboard.png` | Fig. 31: Responsive mobile layout |
| ✅ | `43-mobile-drawer.png` | Fig. 32: Mobile navigation drawer |
| ✅ | `44-dark-mode.png` | Fig. 33: Dark mode |
| ✅ | `../images/er-diagram.png` | Fig. 34: ER diagram (Mermaid, exported with mermaid-cli) |

Ideas for extra figures you could add by hand: the Supabase table editor showing RLS enabled, the output of `supabase/tests/business_rules_test.sql` (13 × PASS), and the Vercel deployment page.
