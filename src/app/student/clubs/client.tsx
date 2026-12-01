"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserMinus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { joinClub, leaveClub } from "../actions";
import { fmtDate } from "@/lib/format";

type Row = {
  club_id: number;
  club_name: string;
  description: string | null;
  advisor_name: string | null;
  members: number;
  position: string | null;
  joined_on: string | null;
};

export function ClubsClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<number | null>(null);
  const [leaving, setLeaving] = React.useState<Row | null>(null);
  const [, startTransition] = React.useTransition();

  const join = (r: Row) => {
    setBusy(r.club_id);
    startTransition(async () => {
      const res = await joinClub(r.club_id);
      setBusy(null);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => (
          <li key={r.club_id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-xs" data-testid={`club-${r.club_id}`}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-heading text-lg font-semibold">{r.club_name}</h3>
              {r.position && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200">{r.position}</span>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="size-3.5" /> {r.members} members · Advisor: {r.advisor_name ?? "—"}</p>
            {r.joined_on && <p className="text-xs text-muted-foreground">Joined {fmtDate(r.joined_on)}</p>}
            <div className="mt-auto pt-4">
              {r.position ? (
                <Button variant="outline" className="w-full" onClick={() => setLeaving(r)} data-testid="leave-club">
                  <UserMinus /> Leave club
                </Button>
              ) : (
                <Button className="w-full" onClick={() => join(r)} disabled={busy === r.club_id} data-testid="join-club">
                  {busy === r.club_id ? <Loader2 className="animate-spin" /> : <UserPlus />} Join club
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!leaving}
        onOpenChange={(o) => !o && setLeaving(null)}
        title="Leave club?"
        confirmLabel="Leave"
        description={
          <>
            You will leave <b>{leaving?.club_name}</b>
            {leaving?.position && leaving.position !== "Member" ? ` and give up your ${leaving.position} position` : ""}.
          </>
        }
        action={() => leaveClub(leaving!.club_id)}
        onDone={() => router.refresh()}
      />
    </>
  );
}
