import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { RegistrationsClient } from "./client";

export const metadata: Metadata = { title: "My registrations" };

export default async function MyRegistrationsPage() {
  const me = await requireRole("Student");
  const supabase = await createClient();
  const { data } = await supabase
    .from("registrations")
    .select("registration_id, registered_at, attendance_status, events(event_id, title, start_time, end_time, status, venues(venue_name), event_categories(category_name))")
    .eq("user_id", me.user_id)
    .order("registered_at", { ascending: false });
  const rows = (data ?? []).map((r) => ({
    registration_id: r.registration_id,
    registered_at: r.registered_at,
    attendance_status: r.attendance_status,
    event_id: r.events?.event_id ?? 0,
    title: r.events?.title ?? "",
    start_time: r.events?.start_time ?? "",
    event_status: r.events?.status ?? "",
    venue_name: r.events?.venues?.venue_name ?? "",
    category_name: r.events?.event_categories?.category_name ?? "",
  }));
  return (
    <>
      <PageHeader eyebrow="My activity" title="My registrations" description="Your full registration history and attendance status." />
      <RegistrationsClient rows={rows} />
    </>
  );
}
