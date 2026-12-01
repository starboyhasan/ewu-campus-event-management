import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "@/components/event-form";
import { createClient } from "@/lib/supabase/server";
import { eventToFormValues, loadEventFormOptions } from "@/lib/event-form-data";

export const metadata: Metadata = { title: "New event" };

export default async function OrganizerNewEventPage() {
  const supabase = await createClient();
  const opts = await loadEventFormOptions(supabase);
  return (
    <>
      <PageHeader eyebrow="Organizer" title="Plan a new event" description="Check venue availability, then submit. An administrator will approve or reject it." />
      <EventForm mode="organizer" eventId={null} defaults={eventToFormValues(null)} {...opts} backHref="/organizer/events" />
    </>
  );
}
