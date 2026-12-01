export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string };

type PgLikeError = { code?: string; message?: string; details?: string | null } | null | undefined;

const CONSTRAINT_MESSAGES: Record<string, string> = {
  registrations_event_user_key: "You are already registered for this event.",
  feedback_event_user_key: "You have already left feedback for this event. Edit it instead.",
  club_members_pkey: "This person is already a member of that club.",
  users_email_key: "That email address is already in use.",
  users_student_id_key: "That student ID is already in use.",
  users_student_id_check: "Student ID must look like 2023-1-60-045.",
  users_phone_check: "Please enter a valid phone number, e.g. +8801711000000.",
  departments_dept_code_key: "A department with this code already exists.",
  departments_dept_name_key: "A department with this name already exists.",
  departments_dept_code_check: "Department code must be 2–6 capital letters (e.g. CSE).",
  clubs_club_name_key: "A club with this name already exists.",
  venues_building_room_no_key: "A venue already exists in that building and room.",
  venues_capacity_check: "Capacity must be greater than zero.",
  event_categories_category_name_key: "A category with this name already exists.",
  events_end_after_start: "The end time must be after the start time.",
  events_deadline_before_start: "The registration deadline must be on or before the start time.",
  events_max_participants_check: "Maximum participants must be greater than zero.",
  events_rejection_reason: "Please give a reason when rejecting an event.",
  events_no_venue_overlap: "This venue is already booked for an overlapping time.",
  feedback_rating_check: "Rating must be between 1 and 5 stars.",
};

/** Translate a PostgREST / Postgres error into a sentence a student can understand. */
export function friendlyDbError(error: PgLikeError, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  const code = error.code ?? "";
  const msg = error.message ?? "";

  // Our own triggers/functions raise SQLSTATE EWxxx with a human message already.
  if (code.startsWith("EW")) return msg;

  for (const [constraint, text] of Object.entries(CONSTRAINT_MESSAGES)) {
    if (msg.includes(constraint)) return text;
  }
  switch (code) {
    case "23505":
      return "That record already exists.";
    case "23503":
      return msg.includes("delete")
        ? "This record is still used elsewhere (e.g. by events or users), so it cannot be deleted."
        : "A linked record does not exist any more. Refresh and try again.";
    case "23514":
      return "Some values are not allowed. Please check the form.";
    case "23502":
      return "Please fill in all required fields.";
    case "42501":
      return "You do not have permission to do that.";
    case "PGRST116":
      return "Record not found or you no longer have access to it.";
    case "22P02":
    case "22007":
    case "22008":
      return "One of the values has an invalid format.";
    default:
      return fallback;
  }
}

export function fail(error: PgLikeError | unknown, fallback?: string): { ok: false; error: string } {
  if (error instanceof Error && !("code" in error)) return { ok: false, error: error.message || (fallback ?? "Error") };
  return { ok: false, error: friendlyDbError(error as PgLikeError, fallback) };
}
