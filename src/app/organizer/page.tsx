import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CalendarPlus, Clock, Star, Ticket } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { fmtDateTime, nowMs } from "@/lib/format";

export const metadata: Metadata = { title: "Organizer dashboard" };

export default async function OrganizerDashboard() {
  const me = await requireRole("Organizer");
  const supabase = await createClient();
  // Q14 â€” correlated scalar subqueries per event
  const { data } = await supabase.rpc("get_my_event_stats");
  const events = data ?? [];
  const now = nowMs();
  const totalReg = events.reduce((s, e) => s + Number(e.registered), 0);
  const rated = events.filter((e) => e.avg_rating != null);
  const avgRating = rated.length ? rated.reduce((s, e) => s + Number(e.avg_rating), 0) / rated.length : null;
  const upcoming = events
    .filter((e) => ["Approved", "Pending"].includes(e.status) && new Date(e.start_time).getTime() > now)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const deadlines = upcoming.filter((e) => new Date(e.registration_deadline).getTime() > now).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Organizer"
        title={`Welcome, ${me.full_name.split(" ")[0]}`}
        description="Your events at a glance. Counts and ratings come from get_my_event_stats() â€” correlated scalar subqueries."
        actions={<Link href="/organizer/events/new" className={buttonVariants()}><CalendarPlus /> New event</Link>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My events" value={events.length} icon={CalendarDays} hint={`${events.filter((e) => e.status === "Pending").length} pending approval`} />
        <StatCard label="Registrations" value={totalReg} icon={Ticket} tone="green" hint="across all my events" />
        <StatCard label="Average rating" value={avgRating ? avgRating.toFixed(2) : "â€”"} icon={Star} tone="gold" hint={`${rated.length} rated events`} />
        <StatCard label="Upcoming" value={upcoming.length} icon={Clock} tone="rose" hint="approved or pending" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="font-heading text-lg font-semibold">My events</h2>
          {events.length ? (
            <ul className="mt-3 divide-y">
              {events.slice(0, 8).map((e) => (
                <li key={e.event_id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/organizer/events/${e.event_id}`} className="font-medium hover:underline">{e.title}</Link>
                    <p className="text-xs text-muted-foreground">{fmtDateTime(e.start_time)}</p>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">{e.registered}/{e.max_participants} reg Â· {e.attended} att</span>
                  {e.avg_rating != null && <span className="text-xs text-gold-foreground dark:text-gold">â˜… {e.avg_rating}</span>}
                  <StatusBadge status={e.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No events yet" description="Create your first event to get started." className="mt-3" />
          )}
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="font-heading text-lg font-semibold">Upcoming registration deadlines</h2>
          {deadlines.length ? (
            <ul className="mt-3 space-y-2">
              {deadlines.map((e) => {
                const pct = Math.min(100, Math.round((Number(e.registered) / e.max_participants) * 100));
                return (
                  <li key={e.event_id} className="rounded-xl border p-3">
                    <p className="font-medium">{e.title}</p>
                    <p className="text-xs text-muted-foreground">Closes {fmtDateTime(e.registration_deadline)}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Seats filled">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{pct}% of seats filled</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Clock} title="No open deadlines" className="mt-3" />
          )}
        </section>
      </div>
    </>
  );
}
