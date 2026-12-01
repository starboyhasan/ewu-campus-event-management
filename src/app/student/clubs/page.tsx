import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { ClubsClient } from "./client";

export const metadata: Metadata = { title: "Clubs" };

export default async function StudentClubsPage() {
  const me = await requireRole("Student");
  const supabase = await createClient();
  const [{ data: clubs }, { data: mine }] = await Promise.all([
    supabase.from("clubs").select("club_id, club_name, description, advisor_name, club_members(count)").order("club_name"),
    supabase.from("club_members").select("club_id, position, joined_on").eq("user_id", me.user_id),
  ]);
  const memberships = new Map((mine ?? []).map((m) => [m.club_id, m]));
  const rows = (clubs ?? []).map((c) => ({
    club_id: c.club_id,
    club_name: c.club_name,
    description: c.description,
    advisor_name: c.advisor_name,
    members: c.club_members?.[0]?.count ?? 0,
    position: memberships.get(c.club_id)?.position ?? null,
    joined_on: memberships.get(c.club_id)?.joined_on ?? null,
  }));
  return (
    <>
      <PageHeader eyebrow="Community" title="Clubs" description="Join or leave EWU clubs. Officer positions are assigned by an administrator." />
      <ClubsClient rows={rows} />
    </>
  );
}
