"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cancelRegistration } from "../actions";
import { fmtDateTime } from "@/lib/format";

type Row = {
  registration_id: number;
  registered_at: string;
  attendance_status: string;
  event_id: number;
  title: string;
  start_time: string;
  event_status: string;
  venue_name: string;
  category_name: string;
};

export function RegistrationsClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [cancelling, setCancelling] = React.useState<Row | null>(null);
  const [now] = React.useState(() => Date.now());
  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(r) => r.registration_id}
        caption="My registrations"
        initialSort={{ key: "start_time", dir: "desc" }}
        searchText={(r) => `${r.title} ${r.venue_name} ${r.category_name}`}
        filters={[
          { key: "att", label: "attendance", options: ["Registered", "Attended", "Absent", "Cancelled"].map((s) => ({ value: s, label: s })), value: (r) => r.attendance_status },
          { key: "when", label: "times", options: [{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }], value: (r) => (new Date(r.start_time).getTime() > now ? "upcoming" : "past") },
        ]}
        emptyTitle="No registrations yet"
        emptyDescription="Browse events and register for one to see it here."
        emptyAction={<Link href="/student/events" className={buttonVariants()}>Browse events</Link>}
        columns={[
          {
            key: "title",
            header: "Event",
            cell: (r) => (
              <div>
                <p className="font-medium">{r.title}</p>
                <p className="text-xs text-muted-foreground">{r.category_name} Â· {r.venue_name}</p>
              </div>
            ),
          },
          { key: "start_time", header: "Event date", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.start_time)}</span> },
          { key: "registered_at", header: "Registered", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.registered_at)}</span> },
          { key: "event_status", header: "Event", cell: (r) => <StatusBadge status={r.event_status} /> },
          { key: "attendance_status", header: "Attendance", cell: (r) => <StatusBadge status={r.attendance_status} /> },
          {
            key: "_act",
            header: "",
            className: "text-right",
            cell: (r) =>
              r.attendance_status === "Registered" && new Date(r.start_time).getTime() > now ? (
                <Button size="sm" variant="outline" onClick={() => setCancelling(r)}>Cancel</Button>
              ) : r.attendance_status === "Attended" ? (
                <Link href={`/student/feedback?rate=${r.event_id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>Feedback</Link>
              ) : null,
          },
        ]}
      />
      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title="Cancel registration?"
        confirmLabel="Cancel registration"
        description={<>Your seat at <b>{cancelling?.title}</b> will be released. You can register again before the deadline if seats remain.</>}
        action={() => cancelRegistration(cancelling!.event_id)}
        onDone={() => router.refresh()}
      />
    </>
  );
}
