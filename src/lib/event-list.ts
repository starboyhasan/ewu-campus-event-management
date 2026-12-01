import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { EventListRow } from "@/components/events-table";

export async function loadEventList(supabase: ServerSupabase, organizerId?: number): Promise<EventListRow[]> {
  let q = supabase
    .from("events")
    .select(
      "event_id, title, status, start_time, max_participants, rejection_reason, event_categories(category_name), clubs(club_name), venues(venue_name), users(full_name), registrations(attendance_status)",
    )
    .order("start_time", { ascending: false });
  if (organizerId) q = q.eq("organizer_id", organizerId);
  const { data } = await q;
  return (data ?? []).map((e) => ({
    event_id: e.event_id,
    title: e.title,
    status: e.status,
    start_time: e.start_time,
    max_participants: e.max_participants,
    rejection_reason: e.rejection_reason,
    category_name: e.event_categories?.category_name ?? "",
    club_name: e.clubs?.club_name ?? null,
    venue_name: e.venues?.venue_name ?? "",
    organizer_name: e.users?.full_name ?? "",
    registered: (e.registrations ?? []).filter((r) => r.attendance_status !== "Cancelled").length,
  }));
}
