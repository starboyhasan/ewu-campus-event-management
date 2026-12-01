"use client";

import { CrudManager } from "@/components/crud-manager";

type Row = { venue_id: number; venue_name: string; building: string; room_no: string; capacity: number; event_count: number };

export function VenuesClient({ rows }: { rows: Row[] }) {
  const buildings = [...new Set(rows.map((r) => r.building))].sort();
  return (
    <CrudManager<Row>
      entity="venues"
      label="Venue"
      rows={rows}
      getKey={(r) => ({ venue_id: r.venue_id })}
      describe={(r) => r.venue_name}
      searchText={(r) => `${r.venue_name} ${r.building} ${r.room_no}`}
      filters={[{ key: "building", label: "buildings", options: buildings.map((b) => ({ value: b, label: b })), value: (r) => r.building }]}
      columns={[
        { key: "venue_name", header: "Venue", cell: (r) => <span className="font-medium">{r.venue_name}</span> },
        { key: "building", header: "Building" },
        { key: "room_no", header: "Room", cell: (r) => <span className="font-mono">{r.room_no}</span> },
        { key: "capacity", header: "Capacity", className: "tabular-nums" },
        { key: "event_count", header: "Events", className: "tabular-nums" },
      ]}
      fields={[
        { name: "venue_name", label: "Venue name", type: "text", required: true, full: true },
        { name: "building", label: "Building", type: "text", required: true, placeholder: "Main Campus" },
        { name: "room_no", label: "Room no.", type: "text", required: true, placeholder: "630" },
        { name: "capacity", label: "Capacity", type: "number", required: true },
      ]}
      emptyDefaults={{ venue_name: "", building: "Main Campus", room_no: "", capacity: 50 }}
      toDefaults={(r) => ({ venue_name: r.venue_name, building: r.building, room_no: r.room_no, capacity: r.capacity })}
    />
  );
}
