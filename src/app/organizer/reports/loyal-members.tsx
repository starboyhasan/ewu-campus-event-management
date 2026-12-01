"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { ResultsTable } from "@/components/results-table";
import { runQuery } from "@/lib/query-actions";

export function LoyalMembers({ clubs, initial }: { clubs: { value: number; label: string }[]; initial: Record<string, unknown>[] }) {
  const [club, setClub] = React.useState(String(clubs[0]?.value ?? ""));
  const [rows, setRows] = React.useState(initial);
  const [pending, startTransition] = React.useTransition();
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <label htmlFor="loyal-club" className="text-sm font-medium">Club</label>
        <NativeSelect
          id="loyal-club"
          className="w-72"
          value={club}
          onChange={(e) => {
            const v = e.target.value;
            setClub(v);
            startTransition(async () => {
              const res = await runQuery("get_loyal_club_members", { p_club_id: v });
              if (res.ok && res.data) setRows(res.data.rows);
              else if (!res.ok) toast.error(res.error);
            });
          }}
        >
          {clubs.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </NativeSelect>
        {pending && <Loader2 className="size-4 animate-spin" />}
      </div>
      <ResultsTable rows={rows} />
    </div>
  );
}
