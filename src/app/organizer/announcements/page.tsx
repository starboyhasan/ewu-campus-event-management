import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AnnouncementsManager } from "@/components/announcements-manager";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { loadAnnouncements } from "@/lib/announcement-list";

export const metadata: Metadata = { title: "Announcements" };

export default async function OrganizerAnnouncementsPage() {
  const me = await requireRole("Organizer");
  const supabase = await createClient();
  const [rows, { data: events }] = await Promise.all([
    loadAnnouncements(supabase, me.user_id, true),
    supabase.from("events").select("event_id, title").eq("organizer_id", me.user_id).order("start_time", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader eyebrow="Engage" title="Announcements" description="Post, edit and delete updates for your own events." />
      <AnnouncementsManager rows={rows} events={events ?? []} allowCampusWide={false} />
    </>
  );
}
