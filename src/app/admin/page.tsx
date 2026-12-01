import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, Ticket, Users, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { ChartCard, DonutChart, SimpleBarChart, SimpleLineChart } from "@/components/charts";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminDashboard() {
  const me = await requireRole("Admin");
  const supabase = await createClient();
  const [{ data: kpiRows }, { data: perCategory }, { data: perMonth }, { data: depts }] = await Promise.all([
    supabase.rpc("get_admin_kpis"), // Q11 — scalar subqueries in SELECT
    supabase.from("v_events_per_category").select("category_name, event_count").order("category_name"),
    supabase.from("v_registrations_per_month").select("month_label, registrations"),
    supabase.rpc("get_department_participation"), // Q12 — subquery in FROM + window
  ]);
  const k = kpiRows?.[0];

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title={`Good day, ${me.full_name.replace(/^(Dr\.|Md\.|Mr\.|Ms\.)\s*/i, "").split(" ")[0]}`}
        description="Campus-wide overview. KPI cards come from a single query built from scalar subqueries (get_admin_kpis)."
        actions={
          <Link href="/admin/approvals" className={buttonVariants()}>
            <ClipboardCheck /> Review {k?.pending_approvals ?? 0} pending
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total users" value={k?.total_users ?? 0} icon={Users} hint={`${k?.total_students ?? 0} students · ${k?.total_organizers ?? 0} organizers`} />
        <StatCard label="Events" value={k?.total_events ?? 0} icon={CalendarDays} tone="gold" hint={`${k?.upcoming_events ?? 0} upcoming`} />
        <StatCard label="Registrations" value={k?.total_registrations ?? 0} icon={Ticket} tone="green" hint="excluding cancelled" />
        <StatCard label="Active clubs" value={k?.active_clubs ?? 0} icon={UsersRound} hint="ran an event in last 6 months" />
        <StatCard label="Pending approvals" value={k?.pending_approvals ?? 0} icon={ClipboardCheck} tone="rose" hint={`avg rating ${k?.avg_rating ?? "—"} ★`} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Events per category" subtitle="View v_events_per_category (correlated COUNT subquery)">
          <SimpleBarChart data={perCategory ?? []} x="category_name" y="event_count" label="Events" />
        </ChartCard>
        <ChartCard title="Registrations per month" subtitle="View v_registrations_per_month (derived table)">
          <SimpleLineChart data={perMonth ?? []} x="month_label" y="registrations" label="Registrations" />
        </ChartCard>
        <ChartCard title="Participation by department" subtitle="get_department_participation() — subquery in FROM + DENSE_RANK()">
          <DonutChart data={(depts ?? []).filter((d) => Number(d.registrations) > 0).map((d) => ({ ...d, registrations: Number(d.registrations) }))} nameKey="dept_code" valueKey="registrations" />
        </ChartCard>
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="font-heading text-base font-semibold">Department ranking</h2>
          <p className="text-xs text-muted-foreground">Share of all registrations</p>
          <ol className="mt-4 space-y-2.5">
            {(depts ?? []).map((d) => (
              <li key={d.dept_code} className="flex items-center gap-3 text-sm">
                <span className="grid size-7 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">{d.participation_rank}</span>
                <span className="w-12 font-mono font-semibold">{d.dept_code}</span>
                <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${d.share_percent ?? 0}%` }} />
                </span>
                <span className="w-24 text-right text-xs text-muted-foreground tabular-nums">{d.registrations} · {d.share_percent ?? 0}%</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
