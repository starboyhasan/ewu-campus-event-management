"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { EntityFormDialog } from "@/components/entity-form-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { announcementSchema } from "@/lib/validation";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/announcement-actions";
import { fmtDateTime } from "@/lib/format";

export type AnnouncementRow = {
  announcement_id: number;
  event_id: number | null;
  event_title: string | null;
  title: string;
  message: string;
  posted_at: string;
  posted_by_name: string;
  mine: boolean;
};

export function AnnouncementsManager({
  rows,
  events,
  allowCampusWide,
}: {
  rows: AnnouncementRow[];
  events: { event_id: number; title: string }[];
  allowCampusWide: boolean;
}) {
  const [editing, setEditing] = React.useState<AnnouncementRow | null>(null);
  const [open, setOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<AnnouncementRow | null>(null);

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(r) => r.announcement_id}
        caption="Announcements"
        initialSort={{ key: "posted_at", dir: "desc" }}
        searchText={(r) => `${r.title} ${r.message} ${r.event_title ?? ""}`}
        searchPlaceholder="Search announcements…"
        filters={[
          {
            key: "event",
            label: "events",
            options: [
              ...(allowCampusWide ? [{ value: "Campus-wide", label: "Campus-wide" }] : []),
              ...events.map((e) => ({ value: e.title, label: e.title })),
            ],
            value: (r) => r.event_title ?? "Campus-wide",
          },
        ]}
        toolbar={
          <Button onClick={() => { setEditing(null); setOpen(true); }} disabled={!allowCampusWide && !events.length} data-testid="add-button">
            <Plus /> New announcement
          </Button>
        }
        emptyTitle="No announcements yet"
        emptyDescription="Post an update so registered students know what to expect."
        columns={[
          {
            key: "title",
            header: "Announcement",
            cell: (r) => (
              <div className="max-w-md">
                <p className="font-medium">{r.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{r.message}</p>
              </div>
            ),
          },
          { key: "event_title", header: "Event", cell: (r) => r.event_title ?? <span className="text-muted-foreground italic">Campus-wide</span> },
          { key: "posted_by_name", header: "Posted by" },
          { key: "posted_at", header: "Posted", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.posted_at)}</span> },
          {
            key: "_actions",
            header: "Actions",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            cell: (r) =>
              r.mine || allowCampusWide ? (
                <div className="inline-flex gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.title}`} onClick={() => { setEditing(r); setOpen(true); }}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${r.title}`} onClick={() => setDeleting(r)}>
                    <Trash2 />
                  </Button>
                </div>
              ) : null,
          },
        ]}
      />
      <EntityFormDialog
        open={open}
        onOpenChange={setOpen}
        wide
        title={editing ? "Edit announcement" : "New announcement"}
        schema={announcementSchema}
        isEdit={!!editing}
        fields={[
          {
            name: "event_id",
            label: allowCampusWide ? "Event (leave empty for campus-wide)" : "Event",
            type: "select",
            required: !allowCampusWide,
            full: true,
            options: events.map((e) => ({ value: e.event_id, label: e.title })),
          },
          { name: "title", label: "Title", type: "text", required: true, full: true },
          { name: "message", label: "Message", type: "textarea", required: true },
        ]}
        defaults={editing ? { event_id: editing.event_id ?? "", title: editing.title, message: editing.message } : { event_id: "", title: "", message: "" }}
        onSubmit={(v) => saveAnnouncement(editing?.announcement_id ?? null, v)}
        submitLabel={editing ? "Save changes" : "Post"}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete announcement?"
        description={<><b>{deleting?.title}</b> will be removed for everyone.</>}
        action={() => deleteAnnouncement(deleting!.announcement_id)}
      />
    </>
  );
}
