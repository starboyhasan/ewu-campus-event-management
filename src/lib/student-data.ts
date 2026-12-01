import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";

/** Event ids the student currently holds an active (non-cancelled) registration for. */
export async function myActiveRegistrationIds(supabase: ServerSupabase, userId: number) {
  const { data } = await supabase.from("registrations").select("event_id").eq("user_id", userId).neq("attendance_status", "Cancelled");
  return new Set((data ?? []).map((r) => r.event_id));
}
