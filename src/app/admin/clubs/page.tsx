import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { ClubsClient } from "./client";

export const metadata: Metadata = { title: "Clubs" };

export default async function ClubsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clubs")
    .select("club_id, club_name, description, advisor_name, founded_on, club_members(count), events(count)")
    .order("club_name");
  const rows = (data ?? []).map(({ club_members, events, ...c }) => ({
    ...c,
    member_count: club_members?.[0]?.count ?? 0,
    event_count: events?.[0]?.count ?? 0,
  }));
  return (
    <>
      <PageHeader eyebrow="Manage" title="Clubs" description="Student clubs and societies. Deleting a club removes its memberships; its events stay as university events." />
      <ClubsClient rows={rows} />
    </>
  );
}
