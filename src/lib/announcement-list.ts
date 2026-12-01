import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { AnnouncementRow } from "@/components/announcements-manager";

export async function loadAnnouncements(supabase: ServerSupabase, meId: number, onlyMine = false): Promise<AnnouncementRow[]> {
  let q = supabase
    .from("announcements")
    .select("announcement_id, event_id, title, message, posted_at, posted_by, events(title), users(full_name)")
    .order("posted_at", { ascending: false });
  if (onlyMine) q = q.eq("posted_by", meId);
  const { data } = await q;
  return (data ?? []).map((a) => ({
    announcement_id: a.announcement_id,
    event_id: a.event_id,
    event_title: a.events?.title ?? null,
    title: a.title,
    message: a.message,
    posted_at: a.posted_at,
    posted_by_name: a.users?.full_name ?? "",
    mine: a.posted_by === meId,
  }));
}
