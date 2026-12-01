"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";
import { adminEventSchema, eventSchema, rejectSchema } from "@/lib/validation";
import { fromDhakaInput } from "@/lib/format";

function revalidateEvents() {
  for (const p of ["/admin", "/admin/events", "/admin/approvals", "/organizer", "/organizer/events", "/student", "/student/events", "/"]) {
    revalidatePath(p);
  }
}

/** Organizer or Admin creates/edits an event. Organizer edits go back to Pending (DB trigger). */
export async function saveEvent(eventId: number | null, values: unknown): Promise<ActionResult<{ event_id: number }>> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const isAdmin = me.role === "Admin";
    const parsed = (isAdmin ? adminEventSchema : eventSchema).safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data as Record<string, unknown> & {
      title: string; description?: string; category_id: number; club_id?: number; venue_id: number;
      start_time: string; end_time: string; registration_deadline: string; max_participants: number;
      organizer_id?: number; status?: string; rejection_reason?: string;
    };

    if (!isAdmin && new Date(fromDhakaInput(v.start_time)) <= new Date()) {
      return { ok: false, error: "Event start time must be in the future." };
    }

    const row = {
      title: v.title,
      description: v.description || null,
      category_id: v.category_id,
      club_id: v.club_id ?? null,
      venue_id: v.venue_id,
      start_time: fromDhakaInput(v.start_time),
      end_time: fromDhakaInput(v.end_time),
      registration_deadline: fromDhakaInput(v.registration_deadline),
      max_participants: v.max_participants,
      ...(isAdmin
        ? {
            organizer_id: v.organizer_id!,
            status: v.status!,
            rejection_reason: v.status === "Rejected" ? v.rejection_reason || "Rejected by administrator." : null,
          }
        : {}),
    };

    const supabase = await createClient();
    if (eventId) {
      let q = supabase.from("events").update(row).eq("event_id", eventId);
      if (!isAdmin) q = q.eq("organizer_id", me.user_id); // server-side ownership check
      const { data, error } = await q.select("event_id, status");
      if (error) return fail(error);
      if (!data?.length) return { ok: false, error: "Event not found, or it is not yours to edit." };
      revalidateEvents();
      return {
        ok: true,
        data: { event_id: data[0].event_id },
        message: !isAdmin && data[0].status === "Pending" ? "Event updated and sent for re-approval" : "Event updated",
      };
    }
    const { data, error } = await supabase
      .from("events")
      .insert({ ...row, organizer_id: isAdmin ? v.organizer_id! : me.user_id })
      .select("event_id")
      .single();
    if (error) return fail(error);
    revalidateEvents();
    return { ok: true, data: { event_id: data.event_id }, message: isAdmin ? "Event created" : "Event submitted for approval" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteEvent(eventId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const supabase = await createClient();
    let q = supabase.from("events").delete().eq("event_id", eventId);
    if (me.role === "Organizer") q = q.eq("organizer_id", me.user_id).in("status", ["Pending", "Rejected"]);
    const { data, error } = await q.select("event_id");
    if (error) return fail(error);
    if (!data?.length) {
      return {
        ok: false,
        error: me.role === "Organizer" ? "Only your own Pending or Rejected events can be deleted. Cancel approved events instead." : "Event not found.",
      };
    }
    revalidateEvents();
    return { ok: true, message: "Event deleted" };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelEvent(eventId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const supabase = await createClient();
    let q = supabase.from("events").update({ status: "Cancelled" }).eq("event_id", eventId).in("status", ["Pending", "Approved"]);
    if (me.role === "Organizer") q = q.eq("organizer_id", me.user_id);
    const { data, error } = await q.select("event_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Only pending or approved events can be cancelled." };
    revalidateEvents();
    return { ok: true, message: "Event cancelled" };
  } catch (e) {
    return fail(e);
  }
}

export async function completeEvent(eventId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    const supabase = await createClient();
    let q = supabase
      .from("events")
      .update({ status: "Completed" })
      .eq("event_id", eventId)
      .eq("status", "Approved")
      .lte("start_time", new Date().toISOString());
    if (me.role === "Organizer") q = q.eq("organizer_id", me.user_id);
    const { data, error } = await q.select("event_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Only approved events that have already started can be marked completed." };
    revalidateEvents();
    return { ok: true, message: "Event marked as completed" };
  } catch (e) {
    return fail(e);
  }
}

export async function approveEvent(eventId: number): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .update({ status: "Approved", rejection_reason: null })
      .eq("event_id", eventId)
      .eq("status", "Pending")
      .select("event_id, title");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "This event is no longer pending." };
    revalidateEvents();
    return { ok: true, message: `Approved “${data[0].title}”` };
  } catch (e) {
    return fail(e);
  }
}

export async function rejectEvent(eventId: number, values: unknown): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const parsed = rejectSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .update({ status: "Rejected", rejection_reason: parsed.data.reason })
      .eq("event_id", eventId)
      .eq("status", "Pending")
      .select("event_id, title");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "This event is no longer pending." };
    revalidateEvents();
    return { ok: true, message: `Rejected “${data[0].title}”` };
  } catch (e) {
    return fail(e);
  }
}

/** Q03 — free venues for a slot (NOT EXISTS). Used live by the event form. */
export async function findFreeVenues(input: {
  start: string;
  end: string;
  minCapacity?: number;
  excludeEventId?: number | null;
}): Promise<ActionResult<{ venue_id: number; venue_name: string; building: string; room_no: string; capacity: number }[]>> {
  try {
    await assertRole("Admin", "Organizer");
    if (!input.start || !input.end) return { ok: false, error: "Choose both a start and an end time." };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_free_venues", {
      p_start: fromDhakaInput(input.start),
      p_end: fromDhakaInput(input.end),
      p_min_capacity: input.minCapacity && input.minCapacity > 0 ? input.minCapacity : 1,
      p_exclude_event_id: input.excludeEventId ?? undefined,
    });
    if (error) return fail(error);
    return { ok: true, data: data ?? [] };
  } catch (e) {
    return fail(e);
  }
}
