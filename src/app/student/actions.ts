"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";
import { feedbackSchema, profileSchema } from "@/lib/validation";

function revalidateStudent() {
  ["/student", "/student/events", "/student/registrations", "/student/feedback", "/student/clubs", "/student/profile"].forEach((p) => revalidatePath(p));
}

/** Register (or re-activate a cancelled registration). Full / deadline / not-approved rules live in the DB trigger. */
export async function registerForEvent(eventId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    if (!Number.isInteger(eventId)) return { ok: false, error: "Invalid event." };
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("registrations")
      .select("registration_id, attendance_status")
      .eq("event_id", eventId)
      .eq("user_id", me.user_id)
      .maybeSingle();

    if (existing && existing.attendance_status !== "Cancelled") return { ok: false, error: "You are already registered for this event." };

    const { error } = existing
      ? await supabase.from("registrations").update({ attendance_status: "Registered" }).eq("registration_id", existing.registration_id)
      : await supabase.from("registrations").insert({ event_id: eventId, user_id: me.user_id });
    if (error) return fail(error);
    revalidateStudent();
    return { ok: true, message: "You're registered! See you there." };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelRegistration(eventId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const supabase = await createClient();
    const { data: ev } = await supabase.from("events").select("start_time").eq("event_id", eventId).maybeSingle();
    if (ev && new Date(ev.start_time) <= new Date()) return { ok: false, error: "This event has already started — the registration can no longer be cancelled." };
    const { data, error } = await supabase
      .from("registrations")
      .update({ attendance_status: "Cancelled" })
      .eq("event_id", eventId)
      .eq("user_id", me.user_id)
      .eq("attendance_status", "Registered")
      .select("registration_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "No active registration found for this event." };
    revalidateStudent();
    return { ok: true, message: "Registration cancelled" };
  } catch (e) {
    return fail(e);
  }
}

export async function saveFeedback(feedbackId: number | null, values: unknown): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const parsed = feedbackSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data;
    const supabase = await createClient();
    if (feedbackId) {
      const { data, error } = await supabase
        .from("feedback")
        .update({ rating: v.rating, comment: v.comment || null })
        .eq("feedback_id", feedbackId)
        .eq("user_id", me.user_id)
        .select("feedback_id");
      if (error) return fail(error);
      if (!data?.length) return { ok: false, error: "Feedback not found." };
      revalidateStudent();
      return { ok: true, message: "Feedback updated" };
    }
    const { error } = await supabase.from("feedback").insert({ event_id: v.event_id, user_id: me.user_id, rating: v.rating, comment: v.comment || null });
    if (error) return fail(error);
    revalidateStudent();
    return { ok: true, message: "Thanks for your feedback!" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteFeedback(feedbackId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const supabase = await createClient();
    const { data, error } = await supabase.from("feedback").delete().eq("feedback_id", feedbackId).eq("user_id", me.user_id).select("feedback_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Feedback not found." };
    revalidateStudent();
    return { ok: true, message: "Feedback deleted" };
  } catch (e) {
    return fail(e);
  }
}

export async function updateProfile(values: unknown): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase
      .from("users")
      .update({ full_name: v.full_name, phone: v.phone || null, dept_id: v.dept_id ?? null, student_id: v.student_id || null })
      .eq("user_id", me.user_id);
    if (error) return fail(error);
    revalidateStudent();
    revalidatePath("/student", "layout");
    return { ok: true, message: "Profile saved" };
  } catch (e) {
    return fail(e);
  }
}

export async function joinClub(clubId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const supabase = await createClient();
    const { error } = await supabase.from("club_members").insert({ club_id: clubId, user_id: me.user_id, position: "Member" });
    if (error) return fail(error);
    revalidateStudent();
    return { ok: true, message: "Welcome to the club!" };
  } catch (e) {
    return fail(e);
  }
}

export async function leaveClub(clubId: number): Promise<ActionResult> {
  try {
    const me = await assertRole("Student");
    const supabase = await createClient();
    const { data, error } = await supabase.from("club_members").delete().eq("club_id", clubId).eq("user_id", me.user_id).select("club_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "You are not a member of this club." };
    revalidateStudent();
    return { ok: true, message: "You left the club" };
  } catch (e) {
    return fail(e);
  }
}
