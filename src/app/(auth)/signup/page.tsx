import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage() {
  const supabase = await createClient();
  const { data: departments } = await supabase.from("departments").select("dept_id, dept_code, dept_name").order("dept_code");
  return (
    <div>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Create your student account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        All new accounts start as <b>Student</b>. An administrator can promote you to Organizer.
      </p>
      <div className="mt-6">
        <SignupForm departments={departments ?? []} />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
