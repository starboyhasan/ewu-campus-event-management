import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { ClubMembersClient } from "./client";

export const metadata: Metadata = { title: "Club members" };

export default async function ClubMembersPage() {
  const supabase = await createClient();
  const [{ data }, { data: clubs }, { data: users }] = await Promise.all([
    supabase
      .from("club_members")
      .select("club_id, user_id, position, joined_on, clubs(club_name), users(full_name, email, student_id)")
      .order("club_id"),
    supabase.from("clubs").select("club_id, club_name").order("club_name"),
    supabase.from("users").select("user_id, full_name, email").order("full_name"),
  ]);
  const rows = (data ?? []).map((m) => ({
    club_id: m.club_id,
    user_id: m.user_id,
    position: m.position,
    joined_on: m.joined_on,
    club_name: m.clubs?.club_name ?? "",
    full_name: m.users?.full_name ?? "",
    email: m.users?.email ?? "",
    student_id: m.users?.student_id ?? null,
  }));
  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Club members"
        description="The M:N junction between users and clubs — composite primary key (club_id, user_id)."
      />
      <ClubMembersClient rows={rows} clubs={clubs ?? []} users={users ?? []} />
    </>
  );
}
