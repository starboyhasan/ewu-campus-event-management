import { notFound } from "next/navigation";
import { EventDetail } from "@/components/event-detail";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function OrganizerEventPage({ params }: PageProps<"/organizer/events/[id]">) {
  const me = await requireRole("Organizer");
  const { id } = await params;
  const eventId = Number(id);
  // Server-side ownership check: organizers only manage their own events.
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("event_id").eq("event_id", eventId).eq("organizer_id", me.user_id).maybeSingle();
  if (!data) notFound();
  return <EventDetail eventId={eventId} base="/organizer/events" />;
}
