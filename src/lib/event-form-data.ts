import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { EventFormValues } from "@/components/event-form";
import { toDhakaInput } from "@/lib/format";

export async function loadEventFormOptions(supabase: ServerSupabase, withOrganizers = false) {
  const [{ data: categories }, { data: clubs }, { data: venues }, organizers] = await Promise.all([
    supabase.from("event_categories").select("category_id, category_name").order("category_name"),
    supabase.from("clubs").select("club_id, club_name").order("club_name"),
    supabase.from("venues").select("venue_id, venue_name, building, room_no, capacity").order("venue_name"),
    withOrganizers
      ? supabase
          .from("users")
          .select("user_id, full_name, roles!inner(role_name)")
          .in("roles.role_name", ["Organizer", "Admin"])
          .order("full_name")
      : Promise.resolve({ data: [] as { user_id: number; full_name: string; roles: { role_name: string } }[] }),
  ]);
  return {
    categories: (categories ?? []).map((c) => ({ value: c.category_id, label: c.category_name })),
    clubs: (clubs ?? []).map((c) => ({ value: c.club_id, label: c.club_name })),
    venues: venues ?? [],
    organizers: (organizers.data ?? []).map((o) => ({ value: o.user_id, label: `${o.full_name} (${o.roles.role_name})` })),
  };
}

type EventRow = {
  title: string;
  description: string | null;
  category_id: number;
  club_id: number | null;
  venue_id: number;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  max_participants: number;
  organizer_id: number;
  status: string;
  rejection_reason: string | null;
};

export function eventToFormValues(e: EventRow | null): EventFormValues {
  if (!e) {
    const d = new Date(Date.now() + 14 * 86400000);
    const day = toDhakaInput(d.toISOString()).slice(0, 10);
    return {
      title: "", description: "", category_id: "", club_id: "", venue_id: "",
      start_time: `${day}T14:00`, end_time: `${day}T16:00`, registration_deadline: `${day}T09:00`,
      max_participants: 40, organizer_id: "", status: "Approved", rejection_reason: "",
    };
  }
  return {
    title: e.title,
    description: e.description ?? "",
    category_id: e.category_id,
    club_id: e.club_id ?? "",
    venue_id: e.venue_id,
    start_time: toDhakaInput(e.start_time),
    end_time: toDhakaInput(e.end_time),
    registration_deadline: toDhakaInput(e.registration_deadline),
    max_participants: e.max_participants,
    organizer_id: e.organizer_id,
    status: e.status,
    rejection_reason: e.rejection_reason ?? "",
  };
}

export const EVENT_EDIT_COLUMNS =
  "event_id, title, description, category_id, club_id, venue_id, start_time, end_time, registration_deadline, max_participants, organizer_id, status, rejection_reason" as const;
