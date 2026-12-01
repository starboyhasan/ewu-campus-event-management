"use client";

import { CrudManager } from "@/components/crud-manager";

type Row = { category_id: number; category_name: string; event_count: number };

export function CategoriesClient({ rows }: { rows: Row[] }) {
  return (
    <CrudManager<Row>
      entity="event_categories"
      label="Category"
      rows={rows}
      getKey={(r) => ({ category_id: r.category_id })}
      describe={(r) => r.category_name}
      searchText={(r) => r.category_name}
      columns={[
        { key: "category_id", header: "ID", className: "tabular-nums text-muted-foreground w-16" },
        { key: "category_name", header: "Name", cell: (r) => <span className="font-medium">{r.category_name}</span> },
        { key: "event_count", header: "Events", className: "tabular-nums" },
      ]}
      fields={[{ name: "category_name", label: "Category name", type: "text", required: true, placeholder: "Seminar", full: true }]}
      emptyDefaults={{ category_name: "" }}
      toDefaults={(r) => ({ category_name: r.category_name })}
    />
  );
}
