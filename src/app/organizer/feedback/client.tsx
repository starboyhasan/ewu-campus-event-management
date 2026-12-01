"use client";

import { useRouter } from "next/navigation";
import { MessageSquareText, Star, UserCheck } from "lucide-react";
import { NativeSelect } from "@/components/native-select";
import { EmptyState } from "@/components/empty-state";
import { DataTable } from "@/components/data-table";
import { fmtDate, fmtDateTime } from "@/lib/format";

type Fb = { feedback_id: number; rating: number; comment: string | null; submitted_at: string; full_name: string; student_id: string | null };
type Missing = { user_id: number; full_name: string; student_id: string | null; email: string; dept_code: string | null };

export function FeedbackClient({
  events,
  selected,
  feedback,
  missing,
}: {
  events: { event_id: number; title: string; start_time: string }[];
  selected: number | null;
  feedback: Fb[];
  missing: Missing[];
}) {
  const router = useRouter();
  if (!events.length) return <EmptyState icon={MessageSquareText} title="No past events yet" description="Feedback appears after your events take place." />;
  const avg = feedback.length ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: feedback.filter((f) => f.rating === n).length }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="fb-event" className="text-sm font-medium">Event</label>
        <NativeSelect id="fb-event" className="w-full sm:w-96" value={selected ?? ""} onChange={(e) => router.push(`/organizer/feedback?event=${e.target.value}`)}>
          {events.map((e) => <option key={e.event_id} value={e.event_id}>{e.title} · {fmtDate(e.start_time)}</option>)}
        </NativeSelect>
      </div>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Average rating</p>
          <p className="mt-1 font-heading text-4xl font-semibold">{feedback.length ? avg.toFixed(2) : "—"}</p>
          <p className="text-sm text-muted-foreground">{feedback.length} review{feedback.length === 1 ? "" : "s"}</p>
          <ul className="mt-4 space-y-1.5">
            {dist.map((d) => (
              <li key={d.n} className="flex items-center gap-2 text-xs">
                <span className="w-6">{d.n}★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-gold" style={{ width: `${feedback.length ? (d.c / feedback.length) * 100 : 0}%` }} /></span>
                <span className="w-5 text-right tabular-nums">{d.c}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          {feedback.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {feedback.map((f) => (
                <li key={f.feedback_id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{f.full_name}</p>
                    <span className="flex items-center gap-0.5 text-gold-foreground dark:text-gold" aria-label={`${f.rating} of 5`}>
                      {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-3.5 ${i < f.rating ? "fill-current" : "opacity-25"}`} />)}
                    </span>
                  </div>
                  {f.comment && <p className="mt-1 text-sm text-muted-foreground">{f.comment}</p>}
                  <p className="mt-2 text-xs text-muted-foreground">{fmtDateTime(f.submitted_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Star} title="No feedback yet for this event" />
          )}
        </section>
      </div>
      <section data-testid="missing-feedback">
        <h2 className="mb-1 flex items-center gap-2 font-heading text-lg font-semibold"><UserCheck className="size-5" /> Attended but no feedback yet</h2>
        <p className="mb-3 text-sm text-muted-foreground">From get_attendees_without_feedback() — EXISTS (attended) AND NOT EXISTS (feedback).</p>
        <DataTable
          rows={missing}
          rowKey={(r) => r.user_id}
          pageSize={8}
          searchText={(r) => `${r.full_name} ${r.email}`}
          emptyTitle="Everyone who attended has left feedback 🎉"
          columns={[
            { key: "full_name", header: "Student" },
            { key: "student_id", header: "Student ID", cell: (r) => <span className="font-mono text-xs">{r.student_id ?? "—"}</span> },
            { key: "email", header: "Email" },
            { key: "dept_code", header: "Dept", cell: (r) => r.dept_code ?? "—" },
          ]}
        />
      </section>
    </div>
  );
}
