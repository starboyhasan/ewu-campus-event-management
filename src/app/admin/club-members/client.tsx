"use client";

import { CrudManager } from "@/components/crud-manager";
import { fmtDate } from "@/lib/format";
import { CLUB_POSITIONS } from "@/lib/validation";

type Row = {
  club_id: number;
  user_id: number;
  position: string;
  joined_on: string;
  club_name: string;
  full_name: string;
  email: string;
  student_id: string | null;
};

export function ClubMembersClient({
  rows,
  clubs,
  users,
}: {
  rows: Row[];
  clubs: { club_id: number; club_name: string }[];
  users: { user_id: number; full_name: string; email: string }[];
}) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <CrudManager<Row>
      entity="club_members"
      label="Member"
      rows={rows}
      getKey={(r) => ({ club_id: r.club_id, user_id: r.user_id })}
      describe={(r) => `${r.full_name} (${r.club_name})`}
      searchText={(r) => `${r.full_name} ${r.email} ${r.student_id ?? ""} ${r.club_name}`}
      filters={[
        { key: "club", label: "clubs", options: clubs.map((c) => ({ value: c.club_name, label: c.club_name })), value: (r) => r.club_name },
        { key: "position", label: "positions", options: CLUB_POSITIONS.map((p) => ({ value: p, label: p })), value: (r) => r.position },
      ]}
      columns={[
        {
          key: "full_name",
          header: "Member",
          cell: (r) => (
            <div>
              <p className="font-medium">{r.full_name}</p>
              <p className="text-xs text-muted-foreground">{r.student_id ?? r.email}</p>
            </div>
          ),
        },
        { key: "club_name", header: "Club" },
        { key: "position", header: "Position" },
        { key: "joined_on", header: "Joined", cell: (r) => fmtDate(r.joined_on) },
      ]}
      fields={[
        { name: "club_id", label: "Club", type: "select", required: true, lockOnEdit: true, full: true, options: clubs.map((c) => ({ value: c.club_id, label: c.club_name })) },
        { name: "user_id", label: "Member", type: "select", required: true, lockOnEdit: true, full: true, options: users.map((u) => ({ value: u.user_id, label: `${u.full_name} · ${u.email}` })) },
        { name: "position", label: "Position", type: "select", required: true, options: CLUB_POSITIONS.map((p) => ({ value: p, label: p })) },
        { name: "joined_on", label: "Joined on", type: "date", required: true },
      ]}
      emptyDefaults={{ club_id: "", user_id: "", position: "Member", joined_on: today }}
      toDefaults={(r) => ({ club_id: r.club_id, user_id: r.user_id, position: r.position, joined_on: r.joined_on })}
    />
  );
}
