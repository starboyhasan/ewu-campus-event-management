import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarCheck, MessageSquareText, Sparkles, Star, Ticket } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { fmtDateTime, fmtRange } from "@/lib/format";

export const metadata: Metadata = { title: "Student dashboard" };

export default async function StudentDashboard() {
  const me = await requireRole("Student");
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [{ data: upcoming }, { data: recommended }, { data: pending }, { data: announcements }, { count: attendedCount }] = await Promise.all([
    supabase
      .from("registrations")
      .select("registration_id, events!inner(event_id, title, start_time, end_time, status, venues(venue_name))")
      .eq("user_id", me.user_id)
      .eq("attendance_status", "Registered")
      .gt("events.start_time", now)
      .order("start_time", { referencedTable: "events" }),
    supabase.rpc("get_recommended_events", { p_limit: 3 }), // Q02 — IN + NOT EXISTS
    supabase.rpc("get_my_pending_feedback"), // Q06b — EXISTS + NOT EXISTS
    supabase.from("announcements").select("announcement_id, title, message, posted_at, events(title)").order("posted_at", { ascending: false }).limit(5),
    supabase.from("registrations").select("*", { count: "exact", head: true }).eq("user_id", me.user_id).eq("attendance_status", "Attended"),
  ]);
  const up = (upcoming ?? []).sort((a, b) => a.events.start_time.localeCompare(b.events.start_time));

  return (
    <>
      <PageHeader
        eyebrow={me.student_id ?? "Student"}
        title={`Hi ${me.full_name.split(" ")[0]} 👋`}
        description="Your upcoming events, personalised recommendations and the latest announcements."
        actions={<Link href="/student/events" className={buttonVariants()}>Browse events</Link>}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Upcoming registrations" value={up.length} icon={Ticket} />
        <StatCard label="Events attended" value={attendedCount ?? 0} icon={CalendarCheck} tone="green" />
        <StatCard label="Awaiting your rating" value={pending?.length ?? 0} icon={Star} tone="gold" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="font-heading text-lg font-semibold">My upcoming events</h2>
          {up.length ? (
            <ul className="mt-3 divide-y" data-testid="upcoming-registrations">
              {up.map((r) => (
                <li key={r.registration_id} className="py-2.5">
                  <p className="font-medium">{r.events.title}</p>
                  <p className="text-xs text-muted-foreground">{fmtRange(r.events.start_time, r.events.end_time)} · {r.events.venues?.venue_name}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Ticket} title="Nothing booked yet" description="Find something you like in Browse events." className="mt-3" />
          )}
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold"><MessageSquareText className="size-5" /> Rate events you attended</h2>
          {pending?.length ? (
            <ul className="mt-3 space-y-2">
              {pending.slice(0, 4).map((p) => (
                <li key={p.event_id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
                  <div>
                    <p className="text-sm font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">{p.category_name}</p>
                  </div>
                  <Link href={`/student/feedback?rate=${p.event_id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>Rate</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Star} title="All caught up" className="mt-3" />
          )}
        </section>
      </div>

      <section className="mt-6" data-testid="recommendations">
        <h2 className="mb-1 flex items-center gap-2 font-heading text-xl font-semibold"><Sparkles className="size-5 text-gold" /> Recommended for you</h2>
        <p className="mb-3 text-sm text-muted-foreground">Based on categories you attended before (IN subquery), excluding events you already joined (NOT EXISTS).</p>
        {recommended?.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recommended.map((e) => <EventCard key={e.event_id} e={e} registered={false} />)}
          </div>
        ) : (
          <EmptyState icon={Sparkles} title="No recommendations yet" description="Attend a few events and we'll suggest similar ones." />
        )}
      </section>

      <section className="mt-6 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold"><Bell className="size-5" /> Recent announcements</h2>
          <Link href="/student/announcements" className="text-sm text-primary hover:underline">View all</Link>
        </div>
        <ul className="mt-3 divide-y">
          {(announcements ?? []).map((a) => (
            <li key={a.announcement_id} className="py-3">
              <p className="font-medium">{a.title}</p>
              <p className="text-sm text-muted-foreground">{a.message}</p>
              <p className="mt-1 text-xs text-muted-foreground">{a.events?.title ?? "Campus-wide"} · {fmtDateTime(a.posted_at)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
