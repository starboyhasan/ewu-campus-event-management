import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AnnouncementsManager } from "@/components/announcements-manager";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { loadAnnouncements } from "@/lib/announcement-list";

export const metadata: Metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  const me = await requireRole("Admin");
  const supabase = await createClient();
  const [rows, { data: events }] = await Promise.all([
    loadAnnouncements(supabase, me.user_id),
    supabase.from("events").select("event_id, title").in("status", ["Approved", "Completed", "Pending"]).order("start_time", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader eyebrow="Manage" title="Announcements" description="Campus-wide notices and event-specific updates from every organizer." />
      <AnnouncementsManager rows={rows} events={events ?? []} allowCampusWide />
    </>
  );
}
