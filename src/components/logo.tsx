import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", inverted = false }: { className?: string; href?: string; inverted?: boolean }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-gold font-heading text-lg font-bold text-gold-foreground shadow-sm ring-1 ring-black/5">
        E
      </span>
      <span className="leading-tight">
        <span className={cn("block font-heading text-base font-semibold tracking-tight", inverted ? "text-sidebar-foreground" : "text-foreground")}>
          EWU Campus Events
        </span>
        <span className={cn("block text-[11px] tracking-wide uppercase", inverted ? "text-sidebar-foreground/60" : "text-muted-foreground")}>
          East West University
        </span>
      </span>
    </Link>
  );
}
