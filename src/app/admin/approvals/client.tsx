"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, Check, ClipboardCheck, Loader2, MapPin, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/empty-state";
import { approveEvent, rejectEvent } from "@/lib/event-actions";
import { fmtRange } from "@/lib/format";

type Row = {
  event_id: number;
  title: string;
  organizer_name: string;
  club_name: string | null;
  category_name: string;
  venue_name: string;
  start_time: string;
  end_time: string;
  max_participants: number;
  has_conflict: boolean;
  conflicting_title: string | null;
};

export function ApprovalsClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [rejecting, setRejecting] = React.useState<Row | null>(null);
  const [reason, setReason] = React.useState("");
  const [reasonError, setReasonError] = React.useState<string | null>(null);

  const approve = (r: Row) => {
    setBusyId(r.event_id);
    startTransition(async () => {
      const res = await approveEvent(r.event_id);
      setBusyId(null);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const reject = () =>
    startTransition(async () => {
      if (!rejecting) return;
      const res = await rejectEvent(rejecting.event_id, { reason });
      if (res.ok) {
        toast.success(res.message);
        setRejecting(null);
        router.refresh();
      } else setReasonError(res.error);
    });

  if (!rows.length) {
    return <EmptyState icon={ClipboardCheck} title="All caught up" description="There are no events waiting for approval." />;
  }

  return (
    <>
      <ul className="grid gap-4 lg:grid-cols-2" data-testid="approval-list">
        {rows.map((r) => (
          <li key={r.event_id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-xs" data-testid={`pending-${r.event_id}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{r.category_name} · {r.club_name ?? "University event"}</p>
                <h3 className="mt-0.5 font-heading text-lg font-semibold">{r.title}</h3>
              </div>
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">Pending</span>
            </div>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex gap-2"><CalendarClock className="size-4 text-muted-foreground" /><dd>{fmtRange(r.start_time, r.end_time)}</dd></div>
              <div className="flex gap-2"><MapPin className="size-4 text-muted-foreground" /><dd>{r.venue_name} · up to {r.max_participants}</dd></div>
              <div className="flex gap-2"><UserRound className="size-4 text-muted-foreground" /><dd>{r.organizer_name}</dd></div>
            </dl>
            {r.has_conflict && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 p-2.5 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-200" role="status">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                Venue clash with approved event “{r.conflicting_title}”. Approval will be blocked.
              </p>
            )}
            <div className="mt-auto flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => { setRejecting(r); setReason(""); setReasonError(null); }} disabled={pending} data-testid="reject-button">
                <X /> Reject
              </Button>
              <Button onClick={() => approve(r)} disabled={pending} data-testid="approve-button">
                {busyId === r.event_id ? <Loader2 className="animate-spin" /> : <Check />} Approve
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject “{rejecting?.title}”</DialogTitle>
            <DialogDescription>The organizer will see this reason on their event.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!reasonError} />
            {reasonError && <p className="text-xs font-medium text-destructive" role="alert">{reasonError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={reject} disabled={pending} data-testid="confirm-reject">
              {pending && <Loader2 className="animate-spin" />} Reject event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
