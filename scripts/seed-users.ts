/**
 * Creates / repairs the three DEMO login accounts using the Supabase Admin API.
 *
 *   SUPABASE_SERVICE_ROLE_KEY=... npm run seed:users
 *
 * The service-role key is read from .env.local and is ONLY used in this local
 * script — it is never imported by the Next.js app or shipped to the browser.
 *
 * Note: supabase/seed.sql already creates every seeded account (including these
 * three) directly in SQL. This script is the API-based alternative and is
 * idempotent: existing accounts get their password reset and role re-applied.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const PASSWORD = "Demo@12345";
const DEMO = [
  { email: "admin@ewu.demo", full_name: "Dr. Nusrat Jahan", role: "Admin", dept: "CSE", student_id: null },
  { email: "organizer@ewu.demo", full_name: "Tahsin Rahman", role: "Organizer", dept: "CSE", student_id: null },
  { email: "student@ewu.demo", full_name: "Ayesha Siddiqua", role: "Student", dept: "CSE", student_id: "2023-1-60-045" },
] as const;

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findAuthUser(email: string) {
  for (let page = 1; page < 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  const { data: roles } = await admin.from("roles").select("role_id, role_name");
  const { data: depts } = await admin.from("departments").select("dept_id, dept_code");

  for (const d of DEMO) {
    let user = await findAuthUser(d.email);
    if (user) {
      const { error } = await admin.auth.admin.updateUserById(user.id, { password: PASSWORD, email_confirm: true });
      if (error) throw error;
      console.log(`✓ ${d.email} exists — password reset`);
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email: d.email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: d.full_name },
      });
      if (error) throw error;
      user = data.user;
      console.log(`✓ ${d.email} created`);
    }
    // the on_auth_user_created trigger inserted the profile as Student; apply the right role
    const { error } = await admin
      .from("users")
      .update({
        full_name: d.full_name,
        role_id: roles?.find((r) => r.role_name === d.role)?.role_id,
        dept_id: depts?.find((x) => x.dept_code === d.dept)?.dept_id ?? null,
        student_id: d.student_id,
      })
      .eq("auth_id", user!.id);
    if (error) throw error;
    console.log(`  role → ${d.role}`);
  }
  console.log(`\nDemo accounts ready. Password for all three: ${PASSWORD}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
