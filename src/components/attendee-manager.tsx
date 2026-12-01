"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { setAttendance } from "@/lib/attendance-actions";
import { fmtDateTime } from "@/lib/format";

export type AttendeeRow = {
  registration_id: number;
  full_name: string;
  email: string;
  student_id: string | null;
  dept_code: string | null;
  registered_at: string;
  attendance_status: string;
};

function csvEscape(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function AttendeeManager({ rows, eventTitle, canMark }: { rows: AttendeeRow[]; eventTitle: string; canMark: boolean }) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<Set<number>>(new Set());
  const [pending, startTransition] = React.useTransition();

  const mark = (ids: number[], status: "Attended" | "Absent" | "Registered") =>
    startTransition(async () => {
      const res = await setAttendance(ids, status);
      if (res.ok) {
        toast.success(res.message);
        setSelected(new Set());
        router.refresh();
      } else toast.error(res.error);
    });

  const exportCsv = () => {
    const header = ["Registration ID", "Name", "Student ID", "Email", "Department", "Registered at", "Attendance"];
    const lines = rows.map((r) =>
      [r.registration_id, r.full_name, r.student_id, r.email, r.dept_code, fmtDateTime(r.registered_at), r.attendance_status].map(csvEscape).join(","),
    );
    const blob = new Blob(["\uFEFF" + [header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${eventTitle.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-attendees.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeIds = rows.filter((r) => r.attendance_status !== "Cancelled").map((r) => r.registration_id);
  const allSelected = activeIds.length > 0 && activeIds.every((id) => selected.has(id));

  return (
    <DataTable
      rows={rows}
      rowKey={(r) => r.registration_id}
      caption="Attendees"
      pageSize={15}
      searchText={(r) => `${r.full_name} ${r.email} ${r.student_id ?? ""}`}
      searchPlaceholder="Search attendees…"
      filters={[
        {
          key: "att",
          label: "statuses",
          options: ["Registered", "Attended", "Absent", "Cancelled"].map((s) => ({ value: s, label: s })),
          value: (r) => r.attendance_status,
        },
      ]}
      emptyTitle="No registrations yet"
      emptyDescription="Students who register will appear here."
      toolbar={
        <>
          {canMark && selected.size > 0 && (
            <>
              <Button variant="secondary" disabled={pending} onClick={() => mark([...selected], "Attended")} data-testid="bulk-attended">
                {pending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Mark {selected.size} attended
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => mark([...selected], "Absent")}>
                <UserX /> Absent
              </Button>
            </>
          )}
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length} data-testid="export-csv">
            <Download /> Export CSV
          </Button>
        </>
      }
      columns={[
        ...(canMark
          ? [
              {
                key: "_select",
                header: "",
                headerClassName: "w-8",
                cell: (r: AttendeeRow) => (
                  <Checkbox
                    aria-label={`Select ${r.full_name}`}
                    disabled={r.attendance_status === "Cancelled"}
                    checked={selected.has(r.registration_id)}
                    onCheckedChange={(c) =>
                      setSelected((s) => {
                        const n = new Set(s);
                        if (c) n.add(r.registration_id);
                        else n.delete(r.registration_id);
                        return n;
                      })
                    }
                  />
                ),
              },
            ]
          : []),
        {
          key: "full_name",
          header: "Student",
          cell: (r) => (
            <div>
              <p className="font-medium">{r.full_name}</p>
              <p className="text-xs text-muted-foreground">{r.email}</p>
            </div>
          ),
        },
        { key: "student_id", header: "Student ID", cell: (r) => <span className="font-mono text-xs">{r.student_id ?? "—"}</span> },
        { key: "dept_code", header: "Dept", cell: (r) => r.dept_code ?? "—" },
        { key: "registered_at", header: "Registered", cell: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.registered_at)}</span> },
        { key: "attendance_status", header: "Attendance", cell: (r) => <StatusBadge status={r.attendance_status} /> },
        ...(canMark
          ? [
              {
                key: "_mark",
                header: allSelected ? "" : "Mark",
                className: "text-right whitespace-nowrap",
                cell: (r: AttendeeRow) =>
                  r.attendance_status === "Cancelled" ? null : (
                    <div className="inline-flex gap-1">
                      <Button size="xs" variant={r.attendance_status === "Attended" ? "default" : "outline"} disabled={pending} onClick={() => mark([r.registration_id], "Attended")} aria-label={`Mark ${r.full_name} attended`}>
                        Present
                      </Button>
                      <Button size="xs" variant={r.attendance_status === "Absent" ? "destructive" : "outline"} disabled={pending} onClick={() => mark([r.registration_id], "Absent")} aria-label={`Mark ${r.full_name} absent`}>
                        Absent
                      </Button>
                    </div>
                  ),
              },
            ]
          : []),
      ]}
    />
  );
}
