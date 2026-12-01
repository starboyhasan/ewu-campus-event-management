import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isRoleName, ROLE_HOME, type RoleName } from "@/lib/roles";

export type CurrentUser = {
  user_id: number;
  auth_id: string;
  full_name: string;
  email: string;
  student_id: string | null;
  phone: string | null;
  dept_id: number | null;
  role: RoleName;
};

/** Current signed-in profile (deduplicated per request). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const sub = claims?.claims?.sub;
  if (!sub) return null;
  const { data } = await supabase
    .from("users")
    .select("user_id, auth_id, full_name, email, student_id, phone, dept_id, roles(role_name)")
    .eq("auth_id", sub)
    .maybeSingle();
  const role = data?.roles?.role_name;
  if (!data || !isRoleName(role)) return null;
  return {
    user_id: data.user_id,
    auth_id: data.auth_id,
    full_name: data.full_name,
    email: data.email,
    student_id: data.student_id,
    phone: data.phone,
    dept_id: data.dept_id,
    role,
  };
});

/** Layer 2 guard for pages/layouts: redirects if the role does not match. */
export async function requireRole(role: RoleName): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(ROLE_HOME[user.role]);
  return user;
}

export class ForbiddenError extends Error {
  constructor(message = "You are not allowed to perform this action.") {
    super(message);
  }
}

/** Layer 2 guard for server actions: throws instead of redirecting. */
export async function assertRole(...roles: RoleName[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ForbiddenError("Your session has expired. Please sign in again.");
  if (!roles.includes(user.role)) throw new ForbiddenError();
  return user;
}
