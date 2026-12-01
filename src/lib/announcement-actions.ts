"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";
import { announcementSchema } from "@/lib/validation";

function revalidate() {
  ["/admin/announcements", "/organizer/announcements", "/student", "/student/announcements"].forEach((p) => revalidatePath(p));
}

export async function saveAnnouncement(id: number | null, values: unknown): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const parsed = announcementSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data;
    const supabase = await createClient();

    if (me.role === "Organizer") {
      if (!v.event_id) return { ok: false, error: "Organizers must attach an announcement to one of their events." };
      const { data: own } = await supabase.from("events").select("event_id").eq("event_id", v.event_id).eq("organizer_id", me.user_id).maybeSingle();
      if (!own) return { ok: false, error: "You can only post announcements for your own events." };
    }

    const row = { event_id: v.event_id ?? null, title: v.title, message: v.message };
    if (id) {
      let q = supabase.from("announcements").update(row).eq("announcement_id", id);
      if (me.role === "Organizer") q = q.eq("posted_by", me.user_id);
      const { data, error } = await q.select("announcement_id");
      if (error) return fail(error);
      if (!data?.length) return { ok: false, error: "Announcement not found or not yours." };
      revalidate();
      return { ok: true, message: "Announcement updated" };
    }
    const { error } = await supabase.from("announcements").insert({ ...row, posted_by: me.user_id });
    if (error) return fail(error);
    revalidate();
    return { ok: true, message: "Announcement posted" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteAnnouncement(id: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const supabase = await createClient();
    let q = supabase.from("announcements").delete().eq("announcement_id", id);
    if (me.role === "Organizer") q = q.eq("posted_by", me.user_id);
    const { data, error } = await q.select("announcement_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Announcement not found or not yours." };
    revalidate();
    return { ok: true, message: "Announcement deleted" };
  } catch (e) {
    return fail(e);
  }
}
