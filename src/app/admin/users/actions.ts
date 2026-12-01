"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";
import { adminCreateUserSchema, adminUserSchema } from "@/lib/validation";

export async function createUser(values: unknown): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const parsed = adminCreateUserSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.rpc("admin_create_user", {
      p_email: v.email,
      p_password: v.password,
      p_full_name: v.full_name,
      p_role: v.role,
      p_dept_id: v.dept_id ?? undefined,
      p_student_id: v.student_id || undefined,
      p_phone: v.phone || undefined,
    });
    if (error) return fail(error);
    revalidatePath("/admin/users");
    return { ok: true, message: `Account created for ${v.full_name}` };
  } catch (e) {
    return fail(e);
  }
}

export async function updateUser(userId: number, values: unknown): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    if (!Number.isInteger(userId)) return { ok: false, error: "Invalid user." };
    const parsed = adminUserSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const v = parsed.data;
    const supabase = await createClient();
    const { data: role } = await supabase.from("roles").select("role_id").eq("role_name", v.role).single();
    if (!role) return { ok: false, error: "Unknown role." };
    const { data, error } = await supabase
      .from("users")
      .update({
        full_name: v.full_name,
        phone: v.phone || null,
        dept_id: v.dept_id ?? null,
        student_id: v.student_id || null,
        role_id: role.role_id,
      })
      .eq("user_id", userId)
      .select("user_id");
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "User not found." };
    revalidatePath("/admin/users");
    return { ok: true, message: "User updated" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteUser(userId: number): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const supabase = await createClient();
    const { error } = await supabase.rpc("admin_delete_user", { p_user_id: userId });
    if (error) return fail(error);
    revalidatePath("/admin/users");
    return { ok: true, message: "User deleted" };
  } catch (e) {
    return fail(e);
  }
}
