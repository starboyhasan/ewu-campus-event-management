"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock, Loader2, MapPin, Timer, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { registerForEvent, cancelRegistration } from "@/app/student/actions";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type EventCardData = {
  event_id: number;
  title: string;
  description?: string | null;
  category_name: string;
  club_name: string | null;
  venue_name: string;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  max_participants: number;
  seats_remaining?: number | null;
};

export function EventCard({ e, registered }: { e: EventCardData; registered: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const closed = new Date(e.registration_deadline) < new Date();
  const full = e.seats_remaining != null && e.seats_remaining <= 0;
  const pct = e.seats_remaining != null ? Math.round(((e.max_participants - e.seats_remaining) / e.max_participants) * 100) : null;

  const act = () =>
    startTransition(async () => {
      const res = registered ? await cancelRegistration(e.event_id) : await registerForEvent(e.event_id);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else toast.error(res.error);
    });

  return (
    <article className="flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition hover:shadow-md" data-testid={`event-card-${e.event_id}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">{e.category_name}</span>
        {registered && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-900 dark:bg-sky-500/15 dark:text-sky-200">Registered</span>}
      </div>
      <h3 className="mt-3 font-heading text-lg leading-snug font-semibold">{e.title}</h3>
      <p className="text-xs text-muted-foreground">{e.club_name ?? "University event"}</p>
      {e.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>}
      <div className="mt-3 space-y-1 text-sm">
        <p className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground" /> {fmtDate(e.start_time)}</p>
        <p className="flex items-center gap-2"><Clock className="size-4 text-muted-foreground" /> {fmtTime(e.start_time)} – {fmtTime(e.end_time)}</p>
        <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /> {e.venue_name}</p>
        <p className="flex items-center gap-2"><Timer className="size-4 text-muted-foreground" /> Register by {fmtDateTime(e.registration_deadline)}</p>
      </div>
      {pct != null && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Users className="size-3.5" /> {e.seats_remaining} of {e.max_participants} seats left</span>
            <span>{pct}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", full ? "bg-destructive" : pct > 80 ? "bg-gold" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      <div className="mt-auto pt-4">
        <Button
          className="w-full"
          variant={registered ? "outline" : "default"}
          onClick={act}
          disabled={pending || (!registered && closed)}
          data-testid={registered ? "cancel-registration" : "register-button"}
        >
          {pending && <Loader2 className="animate-spin" />}
          {registered ? "Cancel registration" : closed ? "Registration closed" : full ? "Event full — try anyway" : "Register"}
        </Button>
      </div>
    </article>
  );
}
