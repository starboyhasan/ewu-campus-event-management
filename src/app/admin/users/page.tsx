import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { UsersClient } from "./client";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requireRole("Admin");
  const supabase = await createClient();
  const [{ data }, { data: departments }] = await Promise.all([
    supabase
      .from("users")
      .select("user_id, full_name, email, student_id, phone, dept_id, created_at, roles(role_name), departments(dept_code)")
      .order("created_at", { ascending: false }),
    supabase.from("departments").select("dept_id, dept_code, dept_name").order("dept_code"),
  ]);
  const rows = (data ?? []).map((u) => ({
    user_id: u.user_id,
    full_name: u.full_name,
    email: u.email,
    student_id: u.student_id,
    phone: u.phone,
    dept_id: u.dept_id,
    created_at: u.created_at,
    role: u.roles?.role_name ?? "Student",
    dept_code: u.departments?.dept_code ?? null,
  }));
  return (
    <>
      <PageHeader eyebrow="Manage" title="Users" description="Create accounts, assign roles (Admin / Organizer / Student) and keep profiles up to date." />
      <UsersClient rows={rows} departments={departments ?? []} myId={me.user_id} />
    </>
  );
}
