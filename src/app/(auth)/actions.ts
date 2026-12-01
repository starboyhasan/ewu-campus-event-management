"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isRoleName, ROLE_HOME } from "@/lib/roles";
import type { ActionResult } from "@/lib/errors";
import { loginSchema, signupSchema } from "@/lib/validation";

export async function signIn(input: z.infer<typeof loginSchema>, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    return { ok: false, error: error?.message === "Email not confirmed" ? "Please confirm your email first." : "Incorrect email or password." };
  }
  const { data: profile } = await supabase
    .from("users")
    .select("roles(role_name)")
    .eq("auth_id", data.user.id)
    .maybeSingle();
  const role = profile?.roles?.role_name;
  if (!isRoleName(role)) {
    await supabase.auth.signOut();
    return { ok: false, error: "Your account has no profile. Contact an administrator." };
  }
  const home = ROLE_HOME[role];
  const safeNext = next && next.startsWith(home) ? next : home;
  redirect(safeNext);
}

export async function signUp(input: z.infer<typeof signupSchema>): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { email, password, full_name, student_id, dept_id } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, student_id: student_id || null, dept_id: dept_id ?? null } },
  });
  if (error) {
    if (/already registered|already exists/i.test(error.message)) return { ok: false, error: "An account with this email already exists." };
    if (/password/i.test(error.message)) return { ok: false, error: error.message };
    return { ok: false, error: "Could not create the account. Please try again." };
  }
  if (!data.session) {
    return { ok: true, message: "Account created! Check your email to confirm it, then sign in." };
  }
  redirect("/student");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
