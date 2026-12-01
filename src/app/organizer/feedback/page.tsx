import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { FeedbackClient } from "./client";

export const metadata: Metadata = { title: "Feedback" };

export default async function OrganizerFeedbackPage({ searchParams }: PageProps<"/organizer/feedback">) {
  const me = await requireRole("Organizer");
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("event_id, title, start_time")
    .eq("organizer_id", me.user_id)
    .in("status", ["Completed", "Approved"])
    .lte("start_time", new Date().toISOString())
    .order("start_time", { ascending: false });

  const requested = Number(sp.event);
  const selected = events?.find((e) => e.event_id === requested)?.event_id ?? events?.[0]?.event_id ?? null;

  const [{ data: feedback }, { data: missing }] = selected
    ? await Promise.all([
        supabase.from("feedback").select("feedback_id, rating, comment, submitted_at, users(full_name, student_id)").eq("event_id", selected).order("submitted_at", { ascending: false }),
        supabase.rpc("get_attendees_without_feedback", { p_event_id: selected }), // Q06 — EXISTS + NOT EXISTS
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <>
      <PageHeader eyebrow="Engage" title="Feedback & ratings" description="Ratings left by attendees, and who attended but has not rated yet (EXISTS + NOT EXISTS)." />
      <FeedbackClient
        events={events ?? []}
        selected={selected}
        feedback={(feedback ?? []).map((f) => ({ ...f, full_name: f.users?.full_name ?? "", student_id: f.users?.student_id ?? null }))}
        missing={missing ?? []}
      />
    </>
  );
}
