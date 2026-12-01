"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/native-select";
import { DataTable } from "@/components/data-table";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteFeedback, saveFeedback } from "../actions";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Row = { feedback_id: number; event_id: number; rating: number; comment: string | null; submitted_at: string; title: string };
type Pending = { event_id: number; title: string; category_name: string; start_time: string };
type Reg = { event_id: number; title: string; attendance_status: string; start_time: string };

function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          data-testid={`star-${n}`}
        >
          <Star className={cn("size-7 transition", n <= value ? "fill-gold text-gold" : "text-muted-foreground/40")} />
        </button>
      ))}
    </div>
  );
}

export function FeedbackClient({ rows, pending, registrations, openFor }: { rows: Row[]; pending: Pending[]; registrations: Reg[]; openFor: number | null }) {
  const router = useRouter();
  const autoOpen = !!openFor && pending.some((p) => p.event_id === openFor);
  const [open, setOpen] = React.useState(autoOpen);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [eventId, setEventId] = React.useState<string>(autoOpen ? String(openFor) : "");
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState("");
  const [deleting, setDeleting] = React.useState<Row | null>(null);
  const [busy, startTransition] = React.useTransition();

  const openNew = (id?: number) => {
    setEditing(null);
    setEventId(id ? String(id) : "");
    setRating(0);
    setComment("");
    setOpen(true);
  };

  const rated = new Set(rows.map((r) => r.event_id));
  const pastRegs = registrations.filter((r) => !rated.has(r.event_id) && new Date(r.start_time) < new Date());

  const submit = () =>
    startTransition(async () => {
      const res = await saveFeedback(editing?.feedback_id ?? null, { event_id: editing?.event_id ?? eventId, rating, comment });
      if (res.ok) {
        toast.success(res.message);
        setOpen(false);
        router.refresh();
      } else toast.error(res.error);
    });

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <section className="rounded-2xl border border-gold/50 bg-accent/40 p-5" data-testid="pending-feedback">
          <h2 className="font-heading text-lg font-semibold">Waiting for your rating</h2>
          <p className="text-sm text-muted-foreground">You attended these events but haven&apos;t left feedback (EXISTS + NOT EXISTS).</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {pending.map((p) => (
              <li key={p.event_id}>
                <Button variant="outline" onClick={() => openNew(p.event_id)}>
                  <Star className="text-gold" /> {p.title} <span className="text-xs text-muted-foreground">· {fmtDate(p.start_time)}</span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DataTable
        rows={rows}
        rowKey={(r) => r.feedback_id}
        caption="My feedback"
        searchText={(r) => `${r.title} ${r.comment ?? ""}`}
        filters={[{ key: "rating", label: "ratings", options: [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} stars` })), value: (r) => String(r.rating) }]}
        toolbar={<Button onClick={() => openNew()} data-testid="add-feedback"><Plus /> Give feedback</Button>}
        emptyTitle="No feedback yet"
        emptyDescription="After you attend an event, rate it here."
        columns={[
          { key: "title", header: "Event", cell: (r) => <span className="font-medium">{r.title}</span> },
          {
            key: "rating",
            header: "Rating",
            cell: (r) => (
              <span className="flex text-gold" aria-label={`${r.rating} of 5`}>
                {Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn("size-4", i < r.rating ? "fill-current" : "opacity-25")} />)}
              </span>
            ),
          },
          { key: "comment", header: "Comment", cell: (r) => <span className="line-clamp-2 max-w-sm text-muted-foreground">{r.comment ?? "—"}</span> },
          { key: "submitted_at", header: "Submitted", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.submitted_at)}</span> },
          {
            key: "_a",
            header: "Actions",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            cell: (r) => (
              <div className="inline-flex gap-1">
                <Button variant="ghost" size="icon-sm" aria-label={`Edit feedback for ${r.title}`} onClick={() => { setEditing(r); setRating(r.rating); setComment(r.comment ?? ""); setOpen(true); }}>
                  <Pencil />
                </Button>
                <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete feedback for ${r.title}`} onClick={() => setDeleting(r)}>
                  <Trash2 />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit feedback — ${editing.title}` : "Give feedback"}</DialogTitle>
            <DialogDescription>Only events you attended can be rated.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            {!editing && (
              <div className="grid gap-1.5">
                <Label htmlFor="fb-event">Event</Label>
                <NativeSelect id="fb-event" value={eventId} onChange={(e) => setEventId(e.target.value)}>
                  <option value="">Select an event…</option>
                  {pastRegs.map((r) => (
                    <option key={r.event_id} value={r.event_id}>
                      {r.title} {r.attendance_status !== "Attended" ? `(${r.attendance_status})` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            <div className="grid gap-1.5">
              <Label>Rating</Label>
              <Stars value={rating} onChange={setRating} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="fb-comment">Comment (optional)</Label>
              <Textarea id="fb-comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={busy || rating < 1 || (!editing && !eventId)} data-testid="submit-feedback">
              {busy && <Loader2 className="animate-spin" />} {editing ? "Save" : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete feedback?"
        description={<>Your rating for <b>{deleting?.title}</b> will be removed.</>}
        action={() => deleteFeedback(deleting!.feedback_id)}
        onDone={() => router.refresh()}
      />
    </div>
  );
}
