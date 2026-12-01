import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { FeedbackClient } from "./client";

export const metadata: Metadata = { title: "My feedback" };

export default async function StudentFeedbackPage({ searchParams }: PageProps<"/student/feedback">) {
  const me = await requireRole("Student");
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: mine }, { data: pending }, { data: attended }] = await Promise.all([
    supabase.from("feedback").select("feedback_id, event_id, rating, comment, submitted_at, events(title)").eq("user_id", me.user_id).order("submitted_at", { ascending: false }),
    supabase.rpc("get_my_pending_feedback"), // Q06b — EXISTS + NOT EXISTS
    // all events (attended or not) to demonstrate the DB rule when picking a non-attended event
    supabase.from("registrations").select("event_id, attendance_status, events(title, start_time)").eq("user_id", me.user_id),
  ]);
  const rate = typeof sp.rate === "string" ? Number(sp.rate) : null;
  return (
    <>
      <PageHeader
        eyebrow="My activity"
        title="My feedback"
        description="Rate events you attended. The database only accepts feedback when an 'Attended' registration EXISTS."
      />
      <FeedbackClient
        rows={(mine ?? []).map((f) => ({ ...f, title: f.events?.title ?? "" }))}
        pending={pending ?? []}
        registrations={(attended ?? []).map((r) => ({ event_id: r.event_id, title: r.events?.title ?? "", attendance_status: r.attendance_status, start_time: r.events?.start_time ?? "" }))}
        openFor={rate}
      />
    </>
  );
}
