import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { VenuesClient } from "./client";

export const metadata: Metadata = { title: "Venues" };

export default async function VenuesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("venues").select("venue_id, venue_name, building, room_no, capacity, events(count)").order("venue_name");
  const rows = (data ?? []).map(({ events, ...v }) => ({ ...v, event_count: events?.[0]?.count ?? 0 }));
  return (
    <>
      <PageHeader eyebrow="Manage" title="Venues" description="Rooms and halls that can be booked. Capacity limits an event's maximum participants." />
      <VenuesClient rows={rows} />
    </>
  );
}
