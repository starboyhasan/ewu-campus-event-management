"use client";

import * as React from "react";
import { Code2, Loader2, Play, Table2, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/native-select";
import { SqlCode } from "@/components/sql-code";
import { ResultsTable } from "@/components/results-table";
import { runQuery } from "@/lib/query-actions";
import type { QueryDef, QueryParam } from "@/lib/query-catalog";
import { cn } from "@/lib/utils";

type Opt = { value: number; label: string };
export type LabOptions = { category: Opt[]; club: Opt[]; event: Opt[]; myEvent: Opt[]; myClub: Opt[] };

const BADGE_COLORS = [
  "bg-primary/10 text-primary ring-primary/20",
  "bg-gold/25 text-gold-foreground ring-gold/40 dark:text-gold",
  "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
];

export function SubqueryBadge({ label, i = 0 }: { label: string; i?: number }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", BADGE_COLORS[i % BADGE_COLORS.length])}>{label}</span>;
}

function defaultFor(p: QueryParam, opts: LabOptions): unknown {
  if (p.default !== undefined) return p.default;
  if (p.type in opts) return (opts as Record<string, Opt[]>)[p.type][0]?.value ?? "";
  return "";
}

function QueryCard({ q, source, opts }: { q: QueryDef; source: string; opts: LabOptions }) {
  const [values, setValues] = React.useState<Record<string, unknown>>(() => Object.fromEntries(q.params.map((p) => [p.name, defaultFor(p, opts)])));
  const [tab, setTab] = React.useState<"sql" | "result">("sql");
  const [result, setResult] = React.useState<{ rows: Record<string, unknown>[]; ms: number } | null>(null);
  const [pending, startTransition] = React.useTransition();

  const run = () =>
    startTransition(async () => {
      const res = await runQuery(q.fn, values);
      if (res.ok && res.data) {
        setResult(res.data);
        setTab("result");
        toast.success(`${q.id}: ${res.data.rows.length} row${res.data.rows.length === 1 ? "" : "s"} in ${res.data.ms} ms`);
      } else if (!res.ok) {
        toast.error(res.error);
      }
    });

  return (
    <article id={q.id} className="scroll-mt-20 rounded-2xl border bg-card shadow-xs" data-testid={`query-${q.fn}`}>
      <header className="flex flex-col gap-2 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-xs text-muted-foreground">
            {q.id} · <span className="text-foreground">{q.fn}()</span> · used on {q.usedOn}
          </p>
          <h2 className="mt-1 font-heading text-lg font-semibold">{q.title}</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{q.explanation}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {q.subqueryTypes.map((t, i) => <SubqueryBadge key={t} label={t} i={i} />)}
          </div>
        </div>
      </header>
      <div className="flex flex-wrap items-end gap-3 border-b bg-muted/30 px-5 py-3">
        {q.params.map((p) => {
          const id = `${q.id}-${p.name}`;
          const set = (v: unknown) => setValues((s) => ({ ...s, [p.name]: v }));
          const val = values[p.name];
          if (p.type === "boolean") {
            return (
              <label key={p.name} htmlFor={id} className="flex h-9 items-center gap-2 text-sm">
                <Checkbox id={id} checked={!!val} onCheckedChange={(c) => set(!!c)} /> {p.label}
              </label>
            );
          }
          const lookup = (opts as Record<string, Opt[] | undefined>)[p.type];
          return (
            <div key={p.name} className="grid gap-1">
              <Label htmlFor={id} className="text-xs">
                {p.label} <span className="font-mono text-muted-foreground">{p.name}</span>
              </Label>
              {lookup || p.type === "select" ? (
                <NativeSelect id={id} className="w-56" value={String(val ?? "")} onChange={(e) => set(e.target.value)}>
                  {p.type !== "select" && <option value="">— none —</option>}
                  {(p.type === "select" ? p.options : lookup!.map((o) => ({ value: String(o.value), label: o.label }))).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </NativeSelect>
              ) : (
                <Input
                  id={id}
                  className="h-9 w-48"
                  type={p.type === "datetime" ? "datetime-local" : p.type}
                  value={String(val ?? "")}
                  onChange={(e) => set(e.target.value)}
                />
              )}
            </div>
          );
        })}
        <Button onClick={run} disabled={pending} className="ml-auto" data-testid={`run-${q.fn}`}>
          {pending ? <Loader2 className="animate-spin" /> : <Play />} Run
        </Button>
      </div>
      <div className="p-5">
        <div role="tablist" aria-label="View" className="mb-3 inline-flex rounded-lg bg-muted p-0.5 text-sm">
          {(["sql", "result"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              disabled={t === "result" && !result}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-40",
                tab === t ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t === "sql" ? <Code2 className="size-3.5" /> : <Table2 className="size-3.5" />}
              {t === "sql" ? "SQL source" : `Result${result ? ` (${result.rows.length})` : ""}`}
            </button>
          ))}
          {result && (
            <span className="ml-2 inline-flex items-center gap-1 px-2 text-xs text-muted-foreground">
              <Timer className="size-3" /> {result.ms} ms
            </span>
          )}
        </div>
        {tab === "sql" ? <SqlCode code={source} /> : result && <ResultsTable rows={result.rows} testId={`result-${q.fn}`} />}
      </div>
    </article>
  );
}

export function QueryLab({ queries, sources, opts }: { queries: QueryDef[]; sources: Record<string, string>; opts: LabOptions }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[220px_1fr]">
      <nav aria-label="Queries" className="hidden xl:block">
        <ul className="sticky top-20 space-y-1 text-sm">
          {queries.map((q) => (
            <li key={q.id}>
              <a href={`#${q.id}`} className="block rounded-md px-2 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                <span className="font-mono text-xs text-foreground">{q.id}</span> {q.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="space-y-6">
        {queries.map((q) => (
          <QueryCard key={q.id} q={q} source={sources[q.fn] ?? "-- source unavailable"} opts={opts} />
        ))}
      </div>
    </div>
  );
}
