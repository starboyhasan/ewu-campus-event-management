import Link from "next/link";
import { Code2 } from "lucide-react";
import { SubqueryBadge } from "@/components/query-lab";

export function ReportSection({
  id,
  title,
  description,
  fn,
  types,
  labHref,
  children,
}: {
  id: string;
  title: string;
  description: string;
  fn: string;
  types: string[];
  labHref: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-xs" aria-labelledby={`${id}-title`} data-testid={`report-${fn}`}>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id={`${id}-title`} className="font-heading text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {types.map((t, i) => <SubqueryBadge key={t} label={t} i={i} />)}
          </div>
        </div>
        <Link href={`${labHref}#${id}`} className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground">
          <Code2 className="size-3.5" /> {fn}()
        </Link>
      </div>
      {children}
    </section>
  );
}
