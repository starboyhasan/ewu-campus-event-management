import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { DepartmentsClient } from "./client";

export const metadata: Metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("departments").select("dept_id, dept_code, dept_name, users(count)").order("dept_code");
  const rows = (data ?? []).map((d) => ({ dept_id: d.dept_id, dept_code: d.dept_code, dept_name: d.dept_name, user_count: d.users?.[0]?.count ?? 0 }));
  return (
    <>
      <PageHeader eyebrow="Manage" title="Departments" description="Academic departments of East West University. Users are linked to a department." />
      <DepartmentsClient rows={rows} />
    </>
  );
}
