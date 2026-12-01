"use client";

import { CrudManager } from "@/components/crud-manager";

type Row = { dept_id: number; dept_code: string; dept_name: string; user_count: number };

export function DepartmentsClient({ rows }: { rows: Row[] }) {
  return (
    <CrudManager<Row>
      entity="departments"
      label="Department"
      rows={rows}
      getKey={(r) => ({ dept_id: r.dept_id })}
      describe={(r) => `${r.dept_code} — ${r.dept_name}`}
      searchText={(r) => `${r.dept_code} ${r.dept_name}`}
      columns={[
        { key: "dept_id", header: "ID", className: "tabular-nums text-muted-foreground w-16" },
        { key: "dept_code", header: "Code", cell: (r) => <span className="font-mono font-semibold">{r.dept_code}</span> },
        { key: "dept_name", header: "Name" },
        { key: "user_count", header: "Users", className: "tabular-nums" },
      ]}
      fields={[
        { name: "dept_code", label: "Code", type: "text", required: true, placeholder: "CSE" },
        { name: "dept_name", label: "Name", type: "text", required: true, placeholder: "Computer Science and Engineering", full: true },
      ]}
      emptyDefaults={{ dept_code: "", dept_name: "" }}
      toDefaults={(r) => ({ dept_code: r.dept_code, dept_name: r.dept_name })}
    />
  );
}
