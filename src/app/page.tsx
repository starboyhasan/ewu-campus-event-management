import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Database, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";
import { fmtDate, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const supabase = await createClient();
  const [user, { data: events }, { count: clubCount }, { count: venueCount }] = await Promise.all([
    getCurrentUser(),
    supabase
      .from("events")
      .select("event_id, title, description, start_time, end_time, event_categories(category_name), venues(venue_name), clubs(club_name)")
      .eq("status", "Approved")
      .gt("start_time", new Date().toISOString())
      .order("start_time")
      .limit(6),
    supabase.from("clubs").select("*", { count: "exact", head: true }),
    supabase.from("venues").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
          <Logo />
          <nav className="ml-auto flex items-center gap-1.5" aria-label="Main">
            <ThemeToggle />
            {user ? (
              <Link href={ROLE_HOME[user.role]} className={buttonVariants()}>
                Go to {user.role} panel <ArrowRight />
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
                  Sign in
                </Link>
                <Link href="/signup" className={buttonVariants()}>
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="relative overflow-hidden bg-sidebar text-sidebar-foreground">
          <div className="bg-grid absolute inset-0 opacity-30" aria-hidden />
          <div className="absolute top-10 -right-40 size-[28rem] rounded-full bg-gold/20 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-sidebar-accent px-3 py-1 text-xs font-semibold tracking-wider text-sidebar-primary uppercase">
                <Sparkles className="size-3.5" /> Fall 2026 · East West University
              </p>
              <h1 className="mt-5 font-heading text-4xl leading-[1.05] font-semibold tracking-tight md:text-6xl">
                Campus life, <span className="text-sidebar-primary italic">scheduled</span> beautifully.
              </h1>
              <p className="mt-5 max-w-xl text-base text-sidebar-foreground/75 md:text-lg">
                Discover seminars, hackathons, cultural nights and career fairs across EWU. Register in a click, track your
                attendance and share feedback — all backed by a fully normalised PostgreSQL database.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={user ? ROLE_HOME[user.role] : "/signup"} className={cn(buttonVariants({ size: "lg" }), "h-11 bg-gold px-5 text-gold-foreground hover:bg-gold/90")}>
                  {user ? "Open my panel" : "Create student account"} <ArrowRight />
                </Link>
                <Link href="#upcoming" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 border-sidebar-border bg-transparent px-5 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}>
                  See upcoming events
                </Link>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 self-end">
              {[
                { k: "Upcoming events", v: events?.length ?? 0, icon: CalendarDays },
                { k: "Student clubs", v: clubCount ?? 0, icon: Users },
                { k: "Campus venues", v: venueCount ?? 0, icon: MapPin },
                { k: "User roles", v: 3, icon: ShieldCheck },
              ].map((s) => (
                <div key={s.k} className="rounded-2xl border border-sidebar-border bg-sidebar-accent/60 p-4">
                  <s.icon className="size-5 text-sidebar-primary" aria-hidden />
                  <dd className="mt-3 font-heading text-3xl font-semibold">{s.v}</dd>
                  <dt className="text-xs text-sidebar-foreground/70">{s.k}</dt>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="upcoming" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-gold-foreground uppercase dark:text-gold">Featured</p>
              <h2 className="mt-1 font-heading text-3xl font-semibold tracking-tight">Upcoming at EWU</h2>
            </div>
            <Link href={user ? "/student/events" : "/login"} className={buttonVariants({ variant: "outline" })}>
              Browse all <ArrowRight />
            </Link>
          </div>
          {events && events.length > 0 ? (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => (
                <li key={e.event_id} className="group flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                      {e.event_categories?.category_name}
                    </span>
                    <span className="text-xs text-muted-foreground">{e.clubs?.club_name ?? "University event"}</span>
                  </div>
                  <h3 className="mt-3 font-heading text-lg leading-snug font-semibold">{e.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>
                  <div className="mt-auto space-y-1 pt-4 text-sm">
                    <p className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground" /> {fmtDate(e.start_time)}</p>
                    <p className="flex items-center gap-2"><Clock className="size-4 text-muted-foreground" /> {fmtTime(e.start_time)} – {fmtTime(e.end_time)}</p>
                    <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /> {e.venues?.venue_name}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 text-muted-foreground">No upcoming events right now — check back soon.</p>
          )}
        </section>

        <section className="border-t bg-muted/40">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 md:grid-cols-3">
            {[
              { t: "Students", d: "Browse, filter and register for events, get recommendations from your history, join clubs and rate events you attended." },
              { t: "Organizers", d: "Plan events, find free venues instantly, mark attendance, post announcements and read feedback." },
              { t: "Admins", d: "Approve events with automatic venue-clash detection, manage every entity and explore campus-wide reports." },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border bg-card p-6">
                <h3 className="font-heading text-xl font-semibold">{c.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.d}</p>
              </div>
            ))}
          </div>
          <div className="mx-auto max-w-7xl px-4 pb-14">
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-primary p-6 text-primary-foreground md:flex-row md:items-center">
              <Database className="size-8 text-gold" aria-hidden />
              <div>
                <p className="font-heading text-lg font-semibold">Built for CSE302 — Database Systems</p>
                <p className="text-sm opacity-80">11 tables in 3NF, triggers for business rules, Row Level Security, and 15+ nested-query functions you can run live in each panel&apos;s SQL Query Lab.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
