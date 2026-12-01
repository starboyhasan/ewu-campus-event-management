"use server";

import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/errors";
import { findQuery } from "@/lib/query-catalog";
import { fromDhakaInput } from "@/lib/format";

type Row = Record<string, unknown>;

/**
 * Runs one whitelisted nested-query function as the CURRENT user (RLS applies).
 * Parameters are coerced according to the catalog definition — nothing else is accepted.
 */
export async function runQuery(fn: string, raw: Record<string, unknown>): Promise<ActionResult<{ rows: Row[]; ms: number }>> {
  try {
    const me = await assertRole("Admin", "Organizer", "Student");
    const def = findQuery(fn);
    if (!def || !def.roles.includes(me.role)) return { ok: false, error: "This query is not available for your role." };

    const args: Record<string, unknown> = {};
    for (const p of def.params) {
      const v = raw[p.name];
      if (v === undefined || v === null || v === "") continue;
      switch (p.type) {
        case "number":
        case "category":
        case "club":
        case "event":
        case "myEvent":
        case "myClub": {
          const n = Number(v);
          if (!Number.isFinite(n)) return { ok: false, error: `${p.label} must be a number.` };
          args[p.name] = n;
          break;
        }
        case "boolean":
          args[p.name] = v === true || v === "true";
          break;
        case "datetime":
          args[p.name] = fromDhakaInput(String(v));
          break;
        default:
          args[p.name] = String(v).slice(0, 200);
      }
    }

    const supabase = await createClient();
    const t0 = performance.now();
    const { data, error } = await supabase.rpc(def.fn as never, args as never);
    const ms = Math.round(performance.now() - t0);
    if (error) return fail(error);
    const rows = Array.isArray(data) ? (data as Row[]) : data ? [data as Row] : [];
    return { ok: true, data: { rows, ms } };
  } catch (e) {
    return fail(e);
  }
}
