"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, Loader2, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-field";
import { EmptyState } from "@/components/empty-state";
import { findFreeVenues } from "@/lib/event-actions";

type Venue = { venue_id: number; venue_name: string; building: string; room_no: string; capacity: number };

export function VenueFinder() {
  const [start, setStart] = React.useState("2026-12-12T10:00");
  const [end, setEnd] = React.useState("2026-12-12T12:00");
  const [cap, setCap] = React.useState(40);
  const [rows, setRows] = React.useState<Venue[] | null>(null);
  const [pending, startTransition] = React.useTransition();

  const search = (e?: React.FormEvent) => {
    e?.preventDefault();
    startTransition(async () => {
      const res = await findFreeVenues({ start, end, minCapacity: cap });
      if (res.ok) setRows(res.data ?? []);
      else toast.error(res.error);
    });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={search} className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs sm:grid-cols-4 sm:items-end">
        <FormField id="vf-start" label="From">
          <Input id="vf-start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        </FormField>
        <FormField id="vf-end" label="To">
          <Input id="vf-end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
        </FormField>
        <FormField id="vf-cap" label="Min. capacity">
          <Input id="vf-cap" type="number" min={1} value={cap} onChange={(e) => setCap(Number(e.target.value))} />
        </FormField>
        <Button type="submit" disabled={pending} data-testid="find-venues">
          {pending ? <Loader2 className="animate-spin" /> : <Search />} Find free venues
        </Button>
      </form>
      {rows &&
        (rows.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="venue-results">
            {rows.map((v) => (
              <li key={v.venue_id} className="rounded-2xl border bg-card p-4 shadow-xs">
                <p className="font-heading text-lg font-semibold">{v.venue_name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Building2 className="size-4" /> {v.building} · Room {v.room_no}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="size-4" /> Capacity {v.capacity}</p>
                <Link href="/organizer/events/new" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Plan an event here</Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Building2} title="No free venue" description="Every venue large enough is booked in that slot. Try another time." />
        ))}
    </div>
  );
}
