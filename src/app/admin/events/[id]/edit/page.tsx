import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "@/components/event-form";
import { createClient } from "@/lib/supabase/server";
import { EVENT_EDIT_COLUMNS, eventToFormValues, loadEventFormOptions } from "@/lib/event-form-data";

export default async function AdminEditEventPage({ params }: PageProps<"/admin/events/[id]/edit">) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId)) notFound();
  const supabase = await createClient();
  const [{ data: e }, opts] = await Promise.all([
    supabase.from("events").select(EVENT_EDIT_COLUMNS).eq("event_id", eventId).maybeSingle(),
    loadEventFormOptions(supabase, true),
  ]);
  if (!e) notFound();
  return (
    <>
      <PageHeader eyebrow="Events" title={`Edit: ${e.title}`} />
      <EventForm mode="admin" eventId={eventId} defaults={eventToFormValues(e)} {...opts} backHref={`/admin/events/${eventId}`} />
    </>
  );
}
