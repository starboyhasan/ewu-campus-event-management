import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
        <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col">
          <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
          <div className="absolute -right-24 -bottom-24 size-96 rounded-full bg-gold/25 blur-3xl" aria-hidden />
          <div className="relative">
            <Logo inverted />
          </div>
          <div className="relative mt-auto max-w-md">
            <p className="text-xs font-semibold tracking-[0.2em] text-sidebar-primary uppercase">Aftabnagar · Dhaka</p>
            <h2 className="mt-3 font-heading text-4xl leading-tight font-semibold">
              Every seminar, contest and cultural night at EWU — in one place.
            </h2>
            <p className="mt-4 text-sm text-sidebar-foreground/70">
              Students discover and register. Organizers plan and track attendance. Admins approve, schedule venues and
              see the whole campus at a glance.
            </p>
          </div>
        </aside>
        <main id="main" className="flex flex-col">
          <div className="flex items-center justify-between p-4">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground lg:invisible">
              ← Home
            </Link>
            <ThemeToggle />
          </div>
          <div className="flex flex-1 items-center justify-center px-4 pb-12">
            <div className="w-full max-w-md">{children}</div>
          </div>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
