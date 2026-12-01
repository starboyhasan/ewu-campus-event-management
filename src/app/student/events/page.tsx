import type { Metadata } from "next";
import { CalendarSearch } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { EventCard } from "@/components/event-card";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { myActiveRegistrationIds } from "@/lib/student-data";
import { fromDhakaInput } from "@/lib/format";
import { BrowseFilters } from "./filters";

export const metadata: Metadata = { title: "Browse events" };

const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : undefined);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export default async function BrowseEventsPage({ searchParams }: PageProps<"/student/events">) {
  const me = await requireRole("Student");
  const sp = await searchParams;
  const supabase = await createClient();
  const from = str(sp.from);
  const to = str(sp.to);

  const [{ data: events, error }, mine, { data: categories }, { data: clubs }, { data: venues }] = await Promise.all([
    // Q01 — correlated scalar subquery computes seats_remaining per event
    supabase.rpc("get_available_events", {
      p_search: str(sp.q),
      p_category_id: num(sp.category),
      p_club_id: num(sp.club),
      p_venue_id: num(sp.venue),
      p_from: from ? fromDhakaInput(`${from}T00:00`) : undefined,
      p_to: to ? fromDhakaInput(`${to}T23:59`) : undefined,
      p_only_available: sp.available === "1",
    }),
    myActiveRegistrationIds(supabase, me.user_id),
    supabase.from("event_categories").select("category_id, category_name").order("category_name"),
    supabase.from("clubs").select("club_id, club_name").order("club_name"),
    supabase.from("venues").select("venue_id, venue_name").order("venue_name"),
  ]);

  return (
    <>
      <PageHeader eyebrow="Discover" title="Browse events" description="Approved upcoming events. Seats remaining are computed in SQL with a correlated COUNT(*) subquery." />
      <BrowseFilters
        categories={(categories ?? []).map((c) => ({ value: c.category_id, label: c.category_name }))}
        clubs={(clubs ?? []).map((c) => ({ value: c.club_id, label: c.club_name }))}
        venues={(venues ?? []).map((v) => ({ value: v.venue_id, label: v.venue_name }))}
      />
      {error ? (
        <p className="mt-6 text-destructive" role="alert">{error.message}</p>
      ) : events?.length ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="event-grid">
          {events.map((e) => <EventCard key={e.event_id} e={e} registered={mine.has(e.event_id)} />)}
        </div>
      ) : (
        <EmptyState icon={CalendarSearch} className="mt-6" title="No events match your filters" description="Try widening the date range or clearing filters." />
      )}
    </>
  );
}
