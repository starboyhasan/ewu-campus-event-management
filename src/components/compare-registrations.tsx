"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { ResultsTable } from "@/components/results-table";
import { runQuery } from "@/lib/query-actions";

/** Q10 interactive: > ALL / > ANY against a chosen category. */
export function CompareRegistrations({ categories, initial }: { categories: { value: number; label: string }[]; initial: { category: number; rows: Record<string, unknown>[] } }) {
  const [category, setCategory] = React.useState(String(initial.category));
  const [mode, setMode] = React.useState("ALL");
  const [rows, setRows] = React.useState(initial.rows);
  const [pending, startTransition] = React.useTransition();

  const load = (c: string, m: string) =>
    startTransition(async () => {
      const res = await runQuery("compare_event_registrations", { p_category_id: c, p_mode: m });
      if (res.ok && res.data) setRows(res.data.rows);
      else if (!res.ok) toast.error(res.error);
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Events with more registrations than</span>
        <NativeSelect aria-label="Comparison" className="w-28" value={mode} onChange={(e) => { setMode(e.target.value); load(category, e.target.value); }}>
          <option value="ALL">ALL</option>
          <option value="ANY">ANY</option>
        </NativeSelect>
        <span>events of</span>
        <NativeSelect aria-label="Category" className="w-48" value={category} onChange={(e) => { setCategory(e.target.value); load(e.target.value, mode); }}>
          {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </NativeSelect>
        {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>
      <ResultsTable rows={rows} />
    </div>
  );
}
