import type { Metadata } from "next";
import { Bell, Megaphone } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Announcements" };

export default async function StudentAnnouncementsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcements")
    .select("announcement_id, title, message, posted_at, events(title), users(full_name)")
    .order("posted_at", { ascending: false });
  return (
    <>
      <PageHeader eyebrow="Community" title="Announcements" description="Campus-wide notices and updates for approved events." />
      {data?.length ? (
        <ol className="relative space-y-4 border-l-2 border-border pl-6">
          {data.map((a) => (
            <li key={a.announcement_id} className="relative">
              <span className="absolute top-4 -left-[33px] grid size-4 place-items-center rounded-full bg-gold ring-4 ring-background" aria-hidden />
              <article className="rounded-2xl border bg-card p-4 shadow-xs">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  {a.events ? <Megaphone className="size-3.5" /> : <Bell className="size-3.5" />} {a.events?.title ?? "Campus-wide"}
                </p>
                <h2 className="mt-1 font-heading text-lg font-semibold">{a.title}</h2>
                <p className="mt-1 text-sm whitespace-pre-line">{a.message}</p>
                <p className="mt-2 text-xs text-muted-foreground">{a.users?.full_name} · {fmtDateTime(a.posted_at)}</p>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState icon={Bell} title="No announcements" />
      )}
    </>
  );
}
