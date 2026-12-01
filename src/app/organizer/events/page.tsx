import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { EventsTable } from "@/components/events-table";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { loadEventList } from "@/lib/event-list";

export const metadata: Metadata = { title: "My events" };

export default async function OrganizerEventsPage() {
  const me = await requireRole("Organizer");
  const supabase = await createClient();
  const rows = await loadEventList(supabase, me.user_id);
  return (
    <>
      <PageHeader
        eyebrow="Organizer"
        title="My events"
        description="Only events you organise are shown. New or edited events go to the admin approval queue as Pending."
      />
      <EventsTable rows={rows} base="/organizer/events" />
    </>
  );
}
