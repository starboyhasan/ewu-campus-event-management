import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "@/components/event-form";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { eventToFormValues, loadEventFormOptions } from "@/lib/event-form-data";

export const metadata: Metadata = { title: "New event" };

export default async function AdminNewEventPage() {
  const me = await requireRole("Admin");
  const supabase = await createClient();
  const opts = await loadEventFormOptions(supabase, true);
  return (
    <>
      <PageHeader eyebrow="Events" title="Create event" description="Events created by an admin can be approved immediately." />
      <EventForm mode="admin" eventId={null} defaults={{ ...eventToFormValues(null), organizer_id: me.user_id }} {...opts} backHref="/admin/events" />
    </>
  );
}
