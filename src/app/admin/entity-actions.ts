"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ENTITY_SCHEMAS, type EntityKey } from "@/lib/entities";
import { fail, type ActionResult } from "@/lib/errors";

type Key = Record<string, string | number>;

const META: Record<EntityKey, { label: string; path: string; pk: string[] }> = {
  departments: { label: "Department", path: "/admin/departments", pk: ["dept_id"] },
  event_categories: { label: "Category", path: "/admin/categories", pk: ["category_id"] },
  venues: { label: "Venue", path: "/admin/venues", pk: ["venue_id"] },
  clubs: { label: "Club", path: "/admin/clubs", pk: ["club_id"] },
  club_members: { label: "Club member", path: "/admin/club-members", pk: ["club_id", "user_id"] },
};

function clean(values: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === "" || v === undefined ? null : v]));
}

function validKey(entity: EntityKey, key: Key | null): key is Key {
  return !!key && META[entity].pk.every((c) => typeof key[c] === "number" && Number.isInteger(key[c]));
}

export async function saveEntity(entity: EntityKey, key: Key | null, values: unknown): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const meta = META[entity];
    if (!meta) return { ok: false, error: "Unknown entity." };
    const parsed = ENTITY_SCHEMAS[entity].safeParse(values);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    const row = clean(parsed.data as Record<string, unknown>);

    const supabase = await createClient();
    if (key) {
      if (!validKey(entity, key)) return { ok: false, error: "Invalid record key." };
      let q = supabase.from(entity).update(row as never);
      for (const c of meta.pk) q = q.eq(c as never, key[c] as never);
      const { data, error } = await q.select();
      if (error) return fail(error);
      if (!data?.length) return { ok: false, error: "Record not found or you no longer have access to it." };
      revalidatePath(meta.path);
      return { ok: true, message: `${meta.label} updated` };
    }
    const { error } = await supabase.from(entity).insert(row as never);
    if (error) return fail(error);
    revalidatePath(meta.path);
    return { ok: true, message: `${meta.label} created` };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteEntity(entity: EntityKey, key: Key): Promise<ActionResult> {
  try {
    await assertRole("Admin");
    const meta = META[entity];
    if (!meta || !validKey(entity, key)) return { ok: false, error: "Invalid record key." };
    const supabase = await createClient();
    let q = supabase.from(entity).delete();
    for (const c of meta.pk) q = q.eq(c as never, key[c] as never);
    const { data, error } = await q.select();
    if (error) return fail(error);
    if (!data?.length) return { ok: false, error: "Record not found or you no longer have access to it." };
    revalidatePath(meta.path);
    return { ok: true, message: `${meta.label} deleted` };
  } catch (e) {
    return fail(e);
  }
}
