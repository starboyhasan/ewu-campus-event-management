import { PageHeader } from "@/components/page-header";
import { QueryLab, SubqueryBadge, type LabOptions } from "@/components/query-lab";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { queriesFor } from "@/lib/query-catalog";
import type { RoleName } from "@/lib/roles";

/** Server wrapper: loads live function definitions (pg_get_functiondef) and dropdown options. */
export async function QueryLabPage({ role }: { role: RoleName }) {
  const me = await requireRole(role);
  const supabase = await createClient();
  const queries = queriesFor(role);

  const [sources, { data: categories }, { data: clubs }, { data: myEvents }, { data: myClubs }] = await Promise.all([
    Promise.all(
      queries.map(async (q) => {
        const { data } = await supabase.rpc("get_query_source", { p_function: q.fn });
        return [q.fn, data ?? ""] as const;
      }),
    ),
    supabase.from("event_categories").select("category_id, category_name").order("category_id"),
    supabase.from("clubs").select("club_id, club_name").order("club_id"),
    role === "Organizer"
      ? supabase.from("events").select("event_id, title").eq("organizer_id", me.user_id).in("status", ["Completed", "Approved"]).order("start_time")
      : supabase.from("events").select("event_id, title").eq("status", "Completed").order("start_time"),
    role === "Organizer"
      ? supabase.from("events").select("club_id, clubs(club_name)").eq("organizer_id", me.user_id).not("club_id", "is", null)
      : Promise.resolve({ data: null }),
  ]);

  const clubOpts = (clubs ?? []).map((c) => ({ value: c.club_id, label: c.club_name }));
  const myClubOpts =
    role === "Organizer" && myClubs
      ? [...new Map(myClubs.map((c) => [c.club_id!, { value: c.club_id!, label: c.clubs?.club_name ?? "" }])).values()]
      : clubOpts;

  const opts: LabOptions = {
    category: (categories ?? []).map((c) => ({ value: c.category_id, label: c.category_name })),
    club: clubOpts,
    event: (myEvents ?? []).map((e) => ({ value: e.event_id, label: e.title })),
    myEvent: (myEvents ?? []).map((e) => ({ value: e.event_id, label: e.title })),
    myClub: myClubOpts,
  };
  const allTypes = [...new Set(queries.flatMap((q) => q.subqueryTypes))];

  return (
    <>
      <PageHeader
        eyebrow="CSE302 · Nested queries"
        title="SQL Query Lab"
        description={`Every report in the ${role} panel is a PostgreSQL function built on nested subqueries. The SQL below is read live from the database catalog; Run executes it as you, so Row Level Security applies.`}
      />
      <div className="mb-6 flex flex-wrap gap-1.5" aria-label="Subquery types covered">
        {allTypes.map((t, i) => <SubqueryBadge key={t} label={t} i={i} />)}
      </div>
      <QueryLab queries={queries} sources={Object.fromEntries(sources)} opts={opts} />
    </>
  );
}
