"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { EntityFormDialog } from "@/components/entity-form-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { adminCreateUserSchema, adminUserSchema } from "@/lib/validation";
import type { FieldConfig } from "@/lib/entities";
import { fmtDate } from "@/lib/format";
import { createUser, deleteUser, updateUser } from "./actions";

type Row = {
  user_id: number;
  full_name: string;
  email: string;
  student_id: string | null;
  phone: string | null;
  dept_id: number | null;
  created_at: string;
  role: string;
  dept_code: string | null;
};

export function UsersClient({
  rows,
  departments,
  myId,
}: {
  rows: Row[];
  departments: { dept_id: number; dept_code: string; dept_name: string }[];
  myId: number;
}) {
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [open, setOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<Row | null>(null);

  const base: FieldConfig[] = [
    { name: "full_name", label: "Full name", type: "text", required: true, full: true },
    { name: "role", label: "Role", type: "select", required: true, options: ["Admin", "Organizer", "Student"].map((r) => ({ value: r, label: r })) },
    { name: "dept_id", label: "Department", type: "select", options: departments.map((d) => ({ value: d.dept_id, label: `${d.dept_code} — ${d.dept_name}` })) },
    { name: "student_id", label: "Student ID", type: "text", placeholder: "2023-1-60-045", hint: "Students only" },
    { name: "phone", label: "Phone", type: "text", placeholder: "+8801711000000" },
  ];
  const createFields: FieldConfig[] = [
    { name: "email", label: "Email", type: "text", required: true, full: true },
    { name: "password", label: "Temporary password", type: "text", required: true, hint: "At least 8 characters", full: true },
    ...base,
  ];

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(r) => r.user_id}
        caption="Users"
        searchText={(r) => `${r.full_name} ${r.email} ${r.student_id ?? ""} ${r.phone ?? ""}`}
        searchPlaceholder="Search name, email, student ID…"
        filters={[
          { key: "role", label: "roles", options: ["Admin", "Organizer", "Student"].map((r) => ({ value: r, label: r })), value: (r) => r.role },
          { key: "dept", label: "departments", options: departments.map((d) => ({ value: d.dept_code, label: d.dept_code })), value: (r) => r.dept_code },
        ]}
        toolbar={
          <Button onClick={() => { setEditing(null); setOpen(true); }} data-testid="add-button">
            <Plus /> Add user
          </Button>
        }
        columns={[
          {
            key: "full_name",
            header: "Name",
            cell: (r) => (
              <div>
                <p className="font-medium">{r.full_name}</p>
                <p className="text-xs text-muted-foreground">{r.email}</p>
              </div>
            ),
          },
          { key: "role", header: "Role", cell: (r) => <StatusBadge status={r.role} /> },
          { key: "student_id", header: "Student ID", cell: (r) => <span className="font-mono text-xs">{r.student_id ?? "—"}</span> },
          { key: "dept_code", header: "Dept", cell: (r) => r.dept_code ?? "—" },
          { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
          { key: "created_at", header: "Joined", cell: (r) => fmtDate(r.created_at) },
          {
            key: "_actions",
            header: "Actions",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            cell: (r) => (
              <div className="inline-flex gap-1">
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.full_name}`} onClick={() => { setEditing(r); setOpen(true); }}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive"
                  aria-label={`Delete ${r.full_name}`}
                  disabled={r.user_id === myId}
                  onClick={() => setDeleting(r)}
                >
                  <Trash2 />
                </Button>
              </div>
            ),
          },
        ]}
      />
      <EntityFormDialog
        open={open}
        onOpenChange={setOpen}
        wide
        title={editing ? `Edit ${editing.full_name}` : "Add user"}
        description={editing ? editing.email : "Creates a confirmed login. Share the temporary password with the user."}
        schema={editing ? adminUserSchema : adminCreateUserSchema}
        fields={editing ? base : createFields}
        isEdit={!!editing}
        defaults={
          editing
            ? { full_name: editing.full_name, role: editing.role, dept_id: editing.dept_id ?? "", student_id: editing.student_id ?? "", phone: editing.phone ?? "" }
            : { email: "", password: "", full_name: "", role: "Student", dept_id: "", student_id: "", phone: "" }
        }
        onSubmit={(v) => (editing ? updateUser(editing.user_id, v) : createUser(v))}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete user?"
        description={
          <>
            <b>{deleting?.full_name}</b> ({deleting?.email}) will lose access. Their registrations, feedback and club memberships are removed too.
          </>
        }
        action={() => deleteUser(deleting!.user_id)}
      />
    </>
  );
}
