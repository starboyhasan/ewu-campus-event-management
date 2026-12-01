"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, CheckCheck, Eye, MoreHorizontal, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cancelEvent, completeEvent, deleteEvent } from "@/lib/event-actions";
import { EVENT_STATUSES } from "@/lib/validation";
import { fmtDateTime } from "@/lib/format";

export type EventListRow = {
  event_id: number;
  title: string;
  status: string;
  start_time: string;
  category_name: string;
  club_name: string | null;
  venue_name: string;
  organizer_name: string;
  max_participants: number;
  registered: number;
  rejection_reason: string | null;
};

type Pending = { kind: "delete" | "cancel" | "complete"; row: EventListRow } | null;

export function EventsTable({ rows, base, showOrganizer }: { rows: EventListRow[]; base: "/admin/events" | "/organizer/events"; showOrganizer?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = React.useState<Pending>(null);
  const categories = [...new Set(rows.map((r) => r.category_name))].sort();

  const copy = {
    delete: { title: "Delete event?", label: "Delete", fn: deleteEvent, desc: "The event and all its registrations, feedback and announcements will be permanently removed." },
    cancel: { title: "Cancel event?", label: "Cancel event", fn: cancelEvent, desc: "Registered students will see the event as Cancelled. This keeps the history." },
    complete: { title: "Mark as completed?", label: "Mark completed", fn: completeEvent, desc: "Use this once the event has taken place. Students who attended can then leave feedback." },
  } as const;

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(r) => r.event_id}
        caption="Events"
        initialSort={{ key: "start_time", dir: "desc" }}
        searchText={(r) => `${r.title} ${r.club_name ?? ""} ${r.venue_name} ${r.organizer_name}`}
        searchPlaceholder="Search events…"
        filters={[
          { key: "status", label: "statuses", options: EVENT_STATUSES.map((s) => ({ value: s, label: s })), value: (r) => r.status },
          { key: "category", label: "categories", options: categories.map((c) => ({ value: c, label: c })), value: (r) => r.category_name },
        ]}
        toolbar={
          <Link href={`${base}/new`} className={buttonVariants()} data-testid="add-event">
            <Plus /> New event
          </Link>
        }
        emptyTitle="No events yet"
        emptyDescription="Create your first event — it will appear here once saved."
        columns={[
          {
            key: "title",
            header: "Event",
            cell: (r) => (
              <div className="max-w-xs">
                <Link href={`${base}/${r.event_id}`} className="font-medium hover:underline">{r.title}</Link>
                <p className="truncate text-xs text-muted-foreground">{r.category_name} · {r.club_name ?? "University event"}</p>
                {r.status === "Rejected" && r.rejection_reason && <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-300">Reason: {r.rejection_reason}</p>}
              </div>
            ),
          },
          { key: "start_time", header: "When", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.start_time)}</span> },
          { key: "venue_name", header: "Venue" },
          ...(showOrganizer ? [{ key: "organizer_name", header: "Organizer" }] : []),
          {
            key: "registered",
            header: "Seats",
            cell: (r) => (
              <span className="tabular-nums">
                {r.registered}/{r.max_participants}
              </span>
            ),
          },
          { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
          {
            key: "_actions",
            header: "",
            className: "text-right",
            cell: (r) => (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${r.title}`} />}>
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => router.push(`${base}/${r.event_id}`)}><Eye /> View & attendees</DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={base === "/organizer/events" && ["Completed", "Cancelled"].includes(r.status)}
                    onClick={() => router.push(`${base}/${r.event_id}/edit`)}
                  >
                    <Pencil /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push(`${base}/${r.event_id}#attendees`)}><Users /> Attendance</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={r.status !== "Approved"} onClick={() => setPending({ kind: "complete", row: r })}><CheckCheck /> Mark completed</DropdownMenuItem>
                  <DropdownMenuItem disabled={!["Pending", "Approved"].includes(r.status)} onClick={() => setPending({ kind: "cancel", row: r })}><Ban /> Cancel event</DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={base === "/organizer/events" && !["Pending", "Rejected"].includes(r.status)}
                    onClick={() => setPending({ kind: "delete", row: r })}
                  >
                    <Trash2 /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          },
        ]}
      />
      {pending && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={copy[pending.kind].title}
          confirmLabel={copy[pending.kind].label}
          destructive={pending.kind !== "complete"}
          description={<><b>{pending.row.title}</b> — {copy[pending.kind].desc}</>}
          action={() => copy[pending.kind].fn(pending.row.event_id)}
          onDone={() => router.refresh()}
        />
      )}
    </>
  );
}
