import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "@/components/event-form";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { EVENT_EDIT_COLUMNS, eventToFormValues, loadEventFormOptions } from "@/lib/event-form-data";

export default async function OrganizerEditEventPage({ params }: PageProps<"/organizer/events/[id]/edit">) {
  const me = await requireRole("Organizer");
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId)) notFound();
  const supabase = await createClient();
  const [{ data: e }, opts] = await Promise.all([
    supabase.from("events").select(EVENT_EDIT_COLUMNS).eq("event_id", eventId).eq("organizer_id", me.user_id).maybeSingle(),
    loadEventFormOptions(supabase),
  ]);
  if (!e || ["Completed", "Cancelled"].includes(e.status)) notFound();
  return (
    <>
      <PageHeader
        eyebrow="Organizer"
        title={`Edit: ${e.title}`}
        description={e.status === "Approved" ? "Saving changes sends this event back to the approval queue." : undefined}
      />
      <EventForm mode="organizer" eventId={eventId} defaults={eventToFormValues(e)} {...opts} backHref={`/organizer/events/${eventId}`} />
    </>
  );
}
