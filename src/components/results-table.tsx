import { fmtDateTime } from "@/lib/format";

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

function render(v: unknown) {
  if (v === null || v === undefined) return <span className="text-muted-foreground">NULL</span>;
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "string" && ISO_RE.test(v)) return fmtDateTime(v);
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** Generic result grid for arbitrary query rows (SQL Query Lab / reports). */
export function ResultsTable({ rows, maxRows = 200, testId }: { rows: Record<string, unknown>[]; maxRows?: number; testId?: string }) {
  if (!rows.length) return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Query returned 0 rows.</p>;
  const cols = Object.keys(rows[0]);
  return (
    <div className="overflow-hidden rounded-xl border bg-card" data-testid={testId}>
      <div className="max-h-[26rem] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
            <tr>
              {cols.map((c) => (
                <th key={c} scope="col" className="px-3 py-2 font-mono font-medium whitespace-nowrap">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.slice(0, maxRows).map((r, i) => (
              <tr key={i} className="hover:bg-muted/40">
                {cols.map((c) => (
                  <td key={c} className="max-w-xs truncate px-3 py-1.5 whitespace-nowrap tabular-nums">{render(r[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
