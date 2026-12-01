import type { RoleName } from "@/lib/roles";

export type QueryParam =
  | { name: string; label: string; type: "category" | "club" | "event" | "myEvent" | "myClub"; default?: number }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; default?: string }
  | { name: string; label: string; type: "datetime" | "date" | "text"; default?: string }
  | { name: string; label: string; type: "number"; default?: number }
  | { name: string; label: string; type: "boolean"; default?: boolean };

export type QueryDef = {
  id: string;
  /** PostgreSQL function name in the public schema (called with supabase.rpc) or a view name */
  fn: string;
  kind: "rpc" | "view";
  title: string;
  explanation: string;
  subqueryTypes: string[];
  usedOn: string;
  roles: RoleName[];
  params: QueryParam[];
};

/**
 * The catalog of nested-query features. Order = Q-number in docs/NESTED_QUERIES.md.
 * Source code shown in the lab comes LIVE from the database via get_query_source().
 */
export const QUERY_CATALOG: QueryDef[] = [
  {
    id: "Q01",
    fn: "get_available_events",
    kind: "rpc",
    title: "Upcoming events with seats remaining",
    explanation: "Lists approved future events and computes, for each row, how many seats are left by counting its registrations.",
    subqueryTypes: ["Correlated scalar subquery"],
    usedOn: "Student › Browse events",
    roles: ["Student", "Organizer", "Admin"],
    params: [
      { name: "p_search", label: "Search text", type: "text", default: "" },
      { name: "p_category_id", label: "Category", type: "category" },
      { name: "p_only_available", label: "Only with free seats", type: "boolean", default: false },
    ],
  },
  {
    id: "Q02",
    fn: "get_recommended_events",
    kind: "rpc",
    title: "Recommended events for me",
    explanation: "Suggests upcoming events in categories I have attended before, excluding events I am already registered for.",
    subqueryTypes: ["IN (subquery)", "NOT EXISTS"],
    usedOn: "Student › Dashboard",
    roles: ["Student"],
    params: [{ name: "p_limit", label: "How many", type: "number", default: 6 }],
  },
  {
    id: "Q03",
    fn: "get_free_venues",
    kind: "rpc",
    title: "Venues free for a time slot",
    explanation: "Returns venues large enough for the event that have NO approved booking overlapping the chosen time.",
    subqueryTypes: ["NOT EXISTS"],
    usedOn: "Organizer › Event form & Venue finder",
    roles: ["Organizer", "Admin"],
    params: [
      { name: "p_start", label: "Start", type: "datetime", default: "2026-12-12T10:00" },
      { name: "p_end", label: "End", type: "datetime", default: "2026-12-12T12:00" },
      { name: "p_min_capacity", label: "Min. capacity", type: "number", default: 40 },
    ],
  },
  {
    id: "Q04",
    fn: "get_popular_events",
    kind: "rpc",
    title: "Events more popular than average",
    explanation: "Groups registrations per event in a derived table and keeps events whose count beats the average count of all events.",
    subqueryTypes: ["Derived table in FROM", "Subquery in HAVING"],
    usedOn: "Admin › Reports",
    roles: ["Admin"],
    params: [],
  },
  {
    id: "Q05",
    fn: "get_top_rated_per_category",
    kind: "rpc",
    title: "Top-rated event in each category",
    explanation: "For every event, compares its average rating with the MAX average inside the same category (correlated on category_id).",
    subqueryTypes: ["Correlated subquery", "Derived table in FROM"],
    usedOn: "Admin › Reports",
    roles: ["Admin"],
    params: [],
  },
  {
    id: "Q06",
    fn: "get_attendees_without_feedback",
    kind: "rpc",
    title: "Attended but no feedback yet",
    explanation: "Students for whom an 'Attended' registration EXISTS for the event but NO feedback row exists.",
    subqueryTypes: ["EXISTS", "NOT EXISTS"],
    usedOn: "Organizer › Feedback",
    roles: ["Organizer", "Admin"],
    params: [{ name: "p_event_id", label: "Event", type: "myEvent" }],
  },
  {
    id: "Q06b",
    fn: "get_my_pending_feedback",
    kind: "rpc",
    title: "Events I still need to rate",
    explanation: "Events where my 'Attended' registration EXISTS and my feedback does NOT EXIST.",
    subqueryTypes: ["EXISTS", "NOT EXISTS"],
    usedOn: "Student › Dashboard & My feedback",
    roles: ["Student"],
    params: [],
  },
  {
    id: "Q07",
    fn: "get_inactive_clubs",
    kind: "rpc",
    title: "Clubs with no approved events this semester",
    explanation: "Clubs whose id is NOT IN the list of clubs that ran an approved/completed event in the semester window.",
    subqueryTypes: ["NOT IN (subquery)", "Scalar subquery in SELECT"],
    usedOn: "Admin › Reports",
    roles: ["Admin"],
    params: [
      { name: "p_from", label: "Semester start", type: "date", default: "2026-09-01" },
      { name: "p_to", label: "Semester end", type: "date", default: "2026-12-31" },
    ],
  },
  {
    id: "Q08",
    fn: "get_events_above_average_rating",
    kind: "rpc",
    title: "Events rated above the overall average",
    explanation: "Keeps events whose average rating is greater than a scalar subquery computing the average of ALL feedback.",
    subqueryTypes: ["Scalar subquery in WHERE/HAVING"],
    usedOn: "Admin › Reports, Organizer › Reports",
    roles: ["Admin", "Organizer"],
    params: [],
  },
  {
    id: "Q08b",
    fn: "get_feedback_above_average",
    kind: "rpc",
    title: "My feedback scored above the campus average",
    explanation: "Feedback rows (visible to me) whose rating is greater than the scalar subquery SELECT AVG(rating) FROM feedback.",
    subqueryTypes: ["Scalar subquery in WHERE"],
    usedOn: "Student › My feedback",
    roles: ["Student", "Organizer", "Admin"],
    params: [],
  },
  {
    id: "Q09",
    fn: "get_loyal_club_members",
    kind: "rpc",
    title: "Students who attended EVERY event of a club",
    explanation: "Relational division: students for whom there is no completed club event that they did not attend.",
    subqueryTypes: ["Relational division (double NOT EXISTS)"],
    usedOn: "Organizer › Reports (most loyal members)",
    roles: ["Organizer", "Admin"],
    params: [{ name: "p_club_id", label: "Club", type: "myClub" }],
  },
  {
    id: "Q10",
    fn: "compare_event_registrations",
    kind: "rpc",
    title: "More registrations than ALL / ANY events of a category",
    explanation: "> ALL: beats every event of the chosen category. > ANY: beats at least one of them.",
    subqueryTypes: ["> ALL (subquery)", "> ANY (subquery)"],
    usedOn: "Organizer › Reports, Admin › Reports",
    roles: ["Organizer", "Admin"],
    params: [
      { name: "p_category_id", label: "Category", type: "category", default: 6 },
      { name: "p_mode", label: "Mode", type: "select", options: [{ value: "ALL", label: "> ALL" }, { value: "ANY", label: "> ANY" }], default: "ALL" },
    ],
  },
  {
    id: "Q11",
    fn: "get_admin_kpis",
    kind: "rpc",
    title: "Dashboard KPIs in one query",
    explanation: "One SELECT whose list is made of independent scalar subqueries — one per KPI card.",
    subqueryTypes: ["Scalar subqueries in SELECT"],
    usedOn: "Admin › Dashboard",
    roles: ["Admin"],
    params: [],
  },
  {
    id: "Q12",
    fn: "get_department_participation",
    kind: "rpc",
    title: "Department participation ranking",
    explanation: "Aggregates registrations per department in a subquery in FROM, joins departments and ranks with DENSE_RANK() OVER.",
    subqueryTypes: ["Subquery in FROM", "Window function"],
    usedOn: "Admin › Reports & Dashboard chart",
    roles: ["Admin"],
    params: [],
  },
  {
    id: "Q13",
    fn: "get_top_organizers",
    kind: "rpc",
    title: "Organizers above the university attendance rate",
    explanation: "Average attendance rate per organizer, kept only if it beats a nested aggregate (average of per-event rates) in HAVING.",
    subqueryTypes: ["Nested aggregate in HAVING", "Derived table in FROM"],
    usedOn: "Admin › Reports",
    roles: ["Admin"],
    params: [],
  },
  {
    id: "Q14",
    fn: "get_my_event_stats",
    kind: "rpc",
    title: "My events with live statistics",
    explanation: "Each of my events with registered / attended counts and average rating, each from a correlated scalar subquery.",
    subqueryTypes: ["Correlated scalar subquery"],
    usedOn: "Organizer › Dashboard",
    roles: ["Organizer"],
    params: [],
  },
  {
    id: "Q15",
    fn: "get_pending_events_with_conflicts",
    kind: "rpc",
    title: "Approval queue with clash detection",
    explanation: "Pending events plus a boolean EXISTS subquery that flags an overlapping approved booking at the same venue.",
    subqueryTypes: ["EXISTS", "Correlated scalar subquery"],
    usedOn: "Admin › Approval queue",
    roles: ["Admin"],
    params: [],
  },
];

export function queriesFor(role: RoleName) {
  return QUERY_CATALOG.filter((q) => q.roles.includes(role));
}

export function findQuery(fn: string) {
  return QUERY_CATALOG.find((q) => q.fn === fn);
}
