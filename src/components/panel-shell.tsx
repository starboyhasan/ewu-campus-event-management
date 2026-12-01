"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, Bell, Building2, CalendarCheck, CalendarDays, CalendarPlus, ClipboardCheck, Code2, Gauge,
  GraduationCap, LayoutGrid, LogOut, Menu, MessageSquareText, Search, Shapes, Ticket, UserCircle, Users, UsersRound,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { signOut } from "@/app/(auth)/actions";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { RoleName } from "@/lib/roles";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: Record<RoleName, { section: string; items: NavItem[] }[]> = {
  Admin: [
    { section: "Overview", items: [
      { href: "/admin", label: "Dashboard", icon: Gauge },
      { href: "/admin/approvals", label: "Approval queue", icon: ClipboardCheck },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      { href: "/admin/queries", label: "SQL Query Lab", icon: Code2 },
    ]},
    { section: "Manage", items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/clubs", label: "Clubs", icon: UsersRound },
      { href: "/admin/club-members", label: "Club members", icon: GraduationCap },
      { href: "/admin/departments", label: "Departments", icon: Building2 },
      { href: "/admin/venues", label: "Venues", icon: LayoutGrid },
      { href: "/admin/categories", label: "Categories", icon: Shapes },
      { href: "/admin/announcements", label: "Announcements", icon: Bell },
    ]},
  ],
  Organizer: [
    { section: "Overview", items: [
      { href: "/organizer", label: "Dashboard", icon: Gauge },
      { href: "/organizer/events", label: "My events", icon: CalendarDays },
      { href: "/organizer/events/new", label: "New event", icon: CalendarPlus },
      { href: "/organizer/venues", label: "Venue finder", icon: Search },
    ]},
    { section: "Engage", items: [
      { href: "/organizer/announcements", label: "Announcements", icon: Bell },
      { href: "/organizer/feedback", label: "Feedback", icon: MessageSquareText },
      { href: "/organizer/reports", label: "Reports", icon: BarChart3 },
      { href: "/organizer/queries", label: "SQL Query Lab", icon: Code2 },
    ]},
  ],
  Student: [
    { section: "Overview", items: [
      { href: "/student", label: "Dashboard", icon: Gauge },
      { href: "/student/events", label: "Browse events", icon: CalendarDays },
      { href: "/student/registrations", label: "My registrations", icon: Ticket },
      { href: "/student/feedback", label: "My feedback", icon: MessageSquareText },
    ]},
    { section: "Community", items: [
      { href: "/student/clubs", label: "Clubs", icon: UsersRound },
      { href: "/student/announcements", label: "Announcements", icon: Bell },
      { href: "/student/profile", label: "Profile", icon: UserCircle },
      { href: "/student/queries", label: "SQL Query Lab", icon: Code2 },
    ]},
  ],
};

const ROOTS = new Set(["/admin", "/organizer", "/student"]);

function NavLinks({ role, onNavigate }: { role: RoleName; onNavigate?: () => void }) {
  const pathname = usePathname();
  const all = NAV[role].flatMap((s) => s.items.map((i) => i.href));
  const isActive = (href: string) => {
    if (ROOTS.has(href)) return pathname === href;
    if (pathname === href) return true;
    // longest matching prefix wins (so /organizer/events/new beats /organizer/events)
    const matches = all.filter((h) => !ROOTS.has(h) && pathname.startsWith(h + "/"));
    return matches.sort((a, b) => b.length - a.length)[0] === href && !all.includes(pathname);
  };
  return (
    <nav aria-label={`${role} navigation`} className="space-y-5">
      {NAV[role].map((s) => (
        <div key={s.section}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.14em] text-sidebar-foreground/50 uppercase">{s.section}</p>
          <ul className="space-y-0.5">
            {s.items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                      active
                        ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({ role, user, onNavigate }: { role: RoleName; user: { full_name: string; email: string }; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-4 pt-5 pb-4">
        <Logo inverted href={`/${role.toLowerCase()}`} />
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sidebar-accent px-2.5 py-1 text-[11px] font-semibold tracking-wider text-sidebar-primary uppercase">
          <CalendarCheck className="size-3" aria-hidden /> {role} panel
        </p>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <NavLinks role={role} onNavigate={onNavigate} />
      </div>
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
            {initials(user.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" data-testid="current-user-name">{user.full_name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{user.email}</p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="icon-sm" aria-label="Sign out" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <LogOut />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function PanelShell({
  role,
  user,
  children,
}: {
  role: RoleName;
  user: { full_name: string; email: string };
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-64 shrink-0 bg-sidebar lg:block">
        <div className="sticky top-0 h-dvh">
          <SidebarBody role={role} user={user} />
        </div>
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody role={role} user={user} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <Menu />
          </Button>
          <span className="font-heading text-sm font-semibold lg:hidden">EWU Campus Events</span>
          <div className="ml-auto flex items-center gap-1">
            <span className="hidden text-xs text-muted-foreground sm:inline">Signed in as <b className="text-foreground">{role}</b></span>
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="flex-1 bg-grid/0 px-3 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
