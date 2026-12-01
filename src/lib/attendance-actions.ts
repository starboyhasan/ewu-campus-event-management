"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";

const STATUSES = ["Registered", "Attended", "Absent", "Cancelled"] as const;
type AttendanceStatus = (typeof STATUSES)[number];

/** Organizer (own events) or Admin marks attendance. RLS + trigger re-check this. */
export async function setAttendance(registrationIds: number[], status: AttendanceStatus): Promise<ActionResult> {
  try {
    const me = await assertRole("Admin", "Organizer");
    if (!STATUSES.includes(status)) return { ok: false, error: "Invalid status." };
    const ids = registrationIds.filter((n) => Number.isInteger(n));
    if (!ids.length) return { ok: false, error: "Select at least one attendee." };
    const supabase = await createClient();

    if (me.role === "Organizer") {
      // server-side ownership check before touching any row
      const { data: owned } = await supabase
        .from("registrations")
        .select("registration_id, events!inner(organizer_id)")
        .in("registration_id", ids)
        .eq("events.organizer_id", me.user_id);
      if ((owned?.length ?? 0) !== ids.length) return { ok: false, error: "You can only mark attendance for your own events." };
    }

    const { data, error } = await supabase
      .from("registrations")
      .update({ attendance_status: status })
      .in("registration_id", ids)
      .select("registration_id, event_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Nothing was updated." };
    const eventId = data[0].event_id;
    revalidatePath(`/organizer/events/${eventId}`);
    revalidatePath(`/admin/events/${eventId}`);
    return { ok: true, message: `${data.length} attendee${data.length > 1 ? "s" : ""} marked ${status}` };
  } catch (e) {
    return fail(e);
  }
}
