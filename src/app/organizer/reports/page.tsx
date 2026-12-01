import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ReportSection } from "@/components/report-section";
import { ResultsTable } from "@/components/results-table";
import { CompareRegistrations } from "@/components/compare-registrations";
import { EmptyState } from "@/components/empty-state";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { LoyalMembers } from "./loyal-members";

export const metadata: Metadata = { title: "Reports" };
const LAB = "/organizer/queries";

export default async function OrganizerReportsPage() {
  const me = await requireRole("Organizer");
  const supabase = await createClient();
  const { data: clubRows } = await supabase.from("events").select("club_id, clubs(club_name)").eq("organizer_id", me.user_id).not("club_id", "is", null);
  const clubs = [...new Map((clubRows ?? []).map((c) => [c.club_id!, { value: c.club_id!, label: c.clubs?.club_name ?? "" }])).values()];

  const [aboveAvg, loyal, compare, categories] = await Promise.all([
    supabase.rpc("get_events_above_average_rating"),
    clubs[0] ? supabase.rpc("get_loyal_club_members", { p_club_id: clubs[0].value }) : Promise.resolve({ data: [] }),
    supabase.rpc("compare_event_registrations", { p_category_id: 6, p_mode: "ALL" }),
    supabase.from("event_categories").select("category_id, category_name").order("category_id"),
  ]);

  return (
    <>
      <PageHeader eyebrow="Engage" title="Reports" description="Nested-query reports for organizers. Your own events are highlighted." />
      <div className="grid gap-5">
        <ReportSection id="Q09" fn="get_loyal_club_members" title="Most loyal members" types={["Relational division (double NOT EXISTS)"]} labHref={LAB}
          description="Students who attended EVERY completed event of the club — there is no club event they did not attend.">
          {clubs.length ? <LoyalMembers clubs={clubs} initial={loyal.data ?? []} /> : <EmptyState title="No club events yet" />}
        </ReportSection>
        <ReportSection id="Q08" fn="get_events_above_average_rating" title="Events rated above the overall average" types={["Scalar subquery in WHERE/HAVING"]} labHref={LAB}
          description={`Overall average: ${aboveAvg.data?.[0]?.overall_average ?? "—"} ★ — your events are marked “is_mine = true”.`}>
          <ResultsTable rows={aboveAvg.data ?? []} />
        </ReportSection>
        <ReportSection id="Q10" fn="compare_event_registrations" title="Registrations vs ALL / ANY events of a category" types={["> ALL (subquery)", "> ANY (subquery)"]} labHref={LAB}
          description="How do events compare against every (ALL) or at least one (ANY) event of a category?">
          <CompareRegistrations categories={(categories.data ?? []).map((c) => ({ value: c.category_id, label: c.category_name }))} initial={{ category: 6, rows: compare.data ?? [] }} />
        </ReportSection>
      </div>
    </>
  );
}
