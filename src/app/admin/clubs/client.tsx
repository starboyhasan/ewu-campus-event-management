"use client";

import { CrudManager } from "@/components/crud-manager";
import { fmtDate } from "@/lib/format";

type Row = {
  club_id: number;
  club_name: string;
  description: string | null;
  advisor_name: string | null;
  founded_on: string | null;
  member_count: number;
  event_count: number;
};

export function ClubsClient({ rows }: { rows: Row[] }) {
  return (
    <CrudManager<Row>
      entity="clubs"
      label="Club"
      rows={rows}
      getKey={(r) => ({ club_id: r.club_id })}
      describe={(r) => r.club_name}
      searchText={(r) => `${r.club_name} ${r.advisor_name ?? ""} ${r.description ?? ""}`}
      columns={[
        {
          key: "club_name",
          header: "Club",
          cell: (r) => (
            <div className="max-w-sm">
              <p className="font-medium">{r.club_name}</p>
              <p className="line-clamp-1 text-xs text-muted-foreground">{r.description}</p>
            </div>
          ),
        },
        { key: "advisor_name", header: "Advisor", cell: (r) => r.advisor_name ?? "—" },
        { key: "founded_on", header: "Founded", cell: (r) => fmtDate(r.founded_on) },
        { key: "member_count", header: "Members", className: "tabular-nums" },
        { key: "event_count", header: "Events", className: "tabular-nums" },
      ]}
      fields={[
        { name: "club_name", label: "Club name", type: "text", required: true, full: true },
        { name: "advisor_name", label: "Faculty advisor", type: "text" },
        { name: "founded_on", label: "Founded on", type: "date" },
        { name: "description", label: "Description", type: "textarea" },
      ]}
      emptyDefaults={{ club_name: "", advisor_name: "", founded_on: "", description: "" }}
      toDefaults={(r) => ({
        club_name: r.club_name,
        advisor_name: r.advisor_name ?? "",
        founded_on: r.founded_on ?? "",
        description: r.description ?? "",
      })}
    />
  );
}
