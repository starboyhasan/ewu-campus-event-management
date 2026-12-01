import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const me = await requireRole("Student");
  const supabase = await createClient();
  const { data: departments } = await supabase.from("departments").select("dept_id, dept_code, dept_name").order("dept_code");
  return (
    <>
      <PageHeader eyebrow="Account" title="My profile" description={`Signed in as ${me.email}. Email and role can only be changed by an administrator.`} />
      <ProfileForm
        departments={departments ?? []}
        defaults={{ full_name: me.full_name, phone: me.phone ?? "", dept_id: me.dept_id ?? "", student_id: me.student_id ?? "" }}
      />
    </>
  );
}
