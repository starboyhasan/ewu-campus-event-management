"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/native-select";

type Opt = { value: number; label: string };

export function BrowseFilters({ categories, clubs, venues }: { categories: Opt[]; clubs: Opt[]; venues: Opt[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = React.useState(params.get("q") ?? "");

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs" role="search">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          set("q", q);
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search events" placeholder="Search title or description…" className="h-9 pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button type="submit">Search</Button>
      </form>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6 lg:items-center">
        <NativeSelect aria-label="Category" value={params.get("category") ?? ""} onChange={(e) => set("category", e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Club" value={params.get("club") ?? ""} onChange={(e) => set("club", e.target.value)}>
          <option value="">All clubs</option>
          {clubs.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Venue" value={params.get("venue") ?? ""} onChange={(e) => set("venue", e.target.value)}>
          <option value="">All venues</option>
          {venues.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </NativeSelect>
        <Input aria-label="From date" type="date" className="h-9" value={params.get("from") ?? ""} onChange={(e) => set("from", e.target.value)} />
        <Input aria-label="To date" type="date" className="h-9" value={params.get("to") ?? ""} onChange={(e) => set("to", e.target.value)} />
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={params.get("available") === "1"} onCheckedChange={(c) => set("available", c ? "1" : "")} aria-label="Seats available only" />
            Seats available
          </label>
          {params.toString() && (
            <Button variant="ghost" size="sm" onClick={() => { setQ(""); router.replace(pathname); }}>
              <X /> Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
