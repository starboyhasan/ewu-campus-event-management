import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ReportSection } from "@/components/report-section";
import { ResultsTable } from "@/components/results-table";
import { CompareRegistrations } from "@/components/compare-registrations";
import { ChartCard, SimpleBarChart } from "@/components/charts";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reports" };

const LAB = "/admin/queries";

export default async function AdminReportsPage() {
  const supabase = await createClient();
  const [popular, topRated, inactive, aboveAvg, depts, organizers, compare, categories] = await Promise.all([
    supabase.rpc("get_popular_events"),
    supabase.rpc("get_top_rated_per_category"),
    supabase.rpc("get_inactive_clubs", {}),
    supabase.rpc("get_events_above_average_rating"),
    supabase.rpc("get_department_participation"),
    supabase.rpc("get_top_organizers"),
    supabase.rpc("compare_event_registrations", { p_category_id: 6, p_mode: "ALL" }),
    supabase.from("event_categories").select("category_id, category_name").order("category_id"),
  ]);
  const semester = inactive.data?.[0];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Reports"
        description="Each report is one PostgreSQL function built on nested subqueries. Click the function name to see its SQL in the Query Lab."
      />
      <div className="grid gap-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <ReportSection id="Q04" fn="get_popular_events" title="Events more popular than average" types={["Derived table in FROM", "Subquery in HAVING"]} labHref={LAB}
            description={`Events whose registration count beats the university average of ${popular.data?.[0]?.university_average ?? "—"} per event.`}>
            <ChartCard title="Registrations" subtitle="above-average events">
              <SimpleBarChart data={(popular.data ?? []).map((r) => ({ name: r.title.length > 14 ? r.title.slice(0, 13) + "…" : r.title, n: Number(r.registration_count) }))} x="name" y="n" label="Registrations" />
            </ChartCard>
          </ReportSection>
          <ReportSection id="Q05" fn="get_top_rated_per_category" title="Top-rated event per category" types={["Correlated subquery", "Derived table in FROM"]} labHref={LAB}
            description="Average rating compared with the per-category MAX via a correlated subquery.">
            <ResultsTable rows={topRated.data ?? []} />
          </ReportSection>
        </div>
        <ReportSection id="Q08" fn="get_events_above_average_rating" title="Events rated above the overall average" types={["Scalar subquery in WHERE/HAVING"]} labHref={LAB}
          description={`Overall average rating across all feedback: ${aboveAvg.data?.[0]?.overall_average ?? "—"} ★`}>
          <ResultsTable rows={(aboveAvg.data ?? []).map(({ is_mine: _m, ...r }) => (void _m, r))} />
        </ReportSection>
        <div className="grid gap-5 lg:grid-cols-2">
          <ReportSection id="Q07" fn="get_inactive_clubs" title="Clubs with no approved events this semester" types={["NOT IN (subquery)"]} labHref={LAB}
            description={semester ? `Semester window ${semester.semester_from} → ${semester.semester_to}` : "Every club ran at least one event this semester."}>
            <ResultsTable rows={(inactive.data ?? []).map(({ semester_from: _a, semester_to: _b, ...r }) => (void _a, void _b, r))} />
          </ReportSection>
          <ReportSection id="Q13" fn="get_top_organizers" title="Organizers above the university attendance rate" types={["Nested aggregate in HAVING"]} labHref={LAB}
            description={`University average attendance rate: ${organizers.data?.[0]?.university_avg_rate ?? "—"}%`}>
            <ResultsTable rows={organizers.data ?? []} />
          </ReportSection>
        </div>
        <ReportSection id="Q12" fn="get_department_participation" title="Department participation ranking" types={["Subquery in FROM", "Window function"]} labHref={LAB}
          description="Registrations aggregated per department in a subquery, joined with departments and ranked with DENSE_RANK().">
          <ResultsTable rows={depts.data ?? []} />
        </ReportSection>
        <ReportSection id="Q10" fn="compare_event_registrations" title="Registrations vs ALL / ANY events of a category" types={["> ALL (subquery)", "> ANY (subquery)"]} labHref={LAB}
          description="Pick a category and a quantifier.">
          <CompareRegistrations
            categories={(categories.data ?? []).map((c) => ({ value: c.category_id, label: c.category_name }))}
            initial={{ category: 6, rows: compare.data ?? [] }}
          />
        </ReportSection>
      </div>
    </>
  );
}
