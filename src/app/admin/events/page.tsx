import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { EventsTable } from "@/components/events-table";
import { createClient } from "@/lib/supabase/server";
import { loadEventList } from "@/lib/event-list";

export const metadata: Metadata = { title: "Events" };

export default async function AdminEventsPage() {
  const supabase = await createClient();
  const rows = await loadEventList(supabase);
  return (
    <>
      <PageHeader eyebrow="Manage" title="All events" description="Every event on campus, in every status. Admin edits bypass the approval queue but still respect venue and capacity rules." />
      <EventsTable rows={rows} base="/admin/events" showOrganizer />
    </>
  );
}
