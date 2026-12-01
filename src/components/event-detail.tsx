import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, MapPin, Pencil, Star, Timer, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { AttendeeManager } from "@/components/attendee-manager";
import { EmptyState } from "@/components/empty-state";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime, fmtRange } from "@/lib/format";

/** Server component shared by /admin/events/[id] and /organizer/events/[id]. RLS limits what loads. */
export async function EventDetail({ eventId, base }: { eventId: number; base: "/admin/events" | "/organizer/events" }) {
  if (!Number.isInteger(eventId)) notFound();
  const supabase = await createClient();
  const [{ data: e }, { data: regs }, { data: feedback }] = await Promise.all([
    supabase
      .from("events")
      .select("*, event_categories(category_name), clubs(club_name), venues(venue_name, building, room_no, capacity), users(full_name)")
      .eq("event_id", eventId)
      .maybeSingle(),
    supabase
      .from("registrations")
      .select("registration_id, registered_at, attendance_status, users(full_name, email, student_id, departments(dept_code))")
      .eq("event_id", eventId)
      .order("registered_at"),
    supabase.from("feedback").select("feedback_id, rating, comment, submitted_at, users(full_name)").eq("event_id", eventId).order("submitted_at", { ascending: false }),
  ]);
  if (!e) notFound();

  const attendees = (regs ?? []).map((r) => ({
    registration_id: r.registration_id,
    registered_at: r.registered_at,
    attendance_status: r.attendance_status,
    full_name: r.users?.full_name ?? "",
    email: r.users?.email ?? "",
    student_id: r.users?.student_id ?? null,
    dept_code: r.users?.departments?.dept_code ?? null,
  }));
  const active = attendees.filter((a) => a.attendance_status !== "Cancelled").length;
  const attended = attendees.filter((a) => a.attendance_status === "Attended").length;
  const avg = feedback?.length ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length : null;
  const canMark = new Date(e.start_time) <= new Date() && ["Approved", "Completed"].includes(e.status);
  const editable = base === "/admin/events" || !["Completed", "Cancelled"].includes(e.status);

  return (
    <>
      <PageHeader
        eyebrow={`${e.event_categories?.category_name} · ${e.clubs?.club_name ?? "University event"}`}
        title={e.title}
        description={e.description ?? undefined}
        actions={
          editable ? (
            <Link href={`${base}/${e.event_id}/edit`} className={buttonVariants({ variant: "outline" })}>
              <Pencil /> Edit event
            </Link>
          ) : undefined
        }
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Info icon={CalendarClock} label="When" value={fmtRange(e.start_time, e.end_time)} />
        <Info icon={MapPin} label="Venue" value={`${e.venues?.venue_name} (${e.venues?.building} ${e.venues?.room_no})`} />
        <Info icon={Timer} label="Registration deadline" value={fmtDateTime(e.registration_deadline)} />
        <Info icon={Users} label="Seats" value={`${active} / ${e.max_participants} registered · ${attended} attended`} />
      </div>
      <div className="mb-8 flex flex-wrap items-center gap-3 text-sm">
        <StatusBadge status={e.status} />
        <span className="text-muted-foreground">Organizer: {e.users?.full_name}</span>
        {e.status === "Rejected" && e.rejection_reason && <span className="text-rose-600 dark:text-rose-300">Rejected: {e.rejection_reason}</span>}
      </div>

      <section id="attendees" className="scroll-mt-20">
        <h2 className="mb-1 font-heading text-xl font-semibold">Attendees</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          {canMark ? "Tick students and mark them present or absent. Export the list as CSV at any time." : "Attendance can be marked once the event has started."}
        </p>
        <AttendeeManager rows={attendees} eventTitle={e.title} canMark={canMark} />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 flex items-center gap-2 font-heading text-xl font-semibold">
          Feedback {avg != null && <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-sm text-accent-foreground"><Star className="size-3.5 fill-current" /> {avg.toFixed(2)} · {feedback?.length}</span>}
        </h2>
        {feedback?.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {feedback.map((f) => (
              <li key={f.feedback_id} className="rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{f.users?.full_name}</p>
                  <span className="text-gold-foreground dark:text-gold" aria-label={`${f.rating} out of 5 stars`}>{"★".repeat(f.rating)}<span className="opacity-25">{"★".repeat(5 - f.rating)}</span></span>
                </div>
                {f.comment && <p className="mt-1 text-sm text-muted-foreground">{f.comment}</p>}
                <p className="mt-2 text-xs text-muted-foreground">{fmtDateTime(f.submitted_at)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Star} title="No feedback yet" description="Students who attended can rate the event after it ends." />
        )}
      </section>
    </>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
