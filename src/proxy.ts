import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isRoleName, requiredRoleFor, ROLE_HOME } from "@/lib/roles";
import type { Database } from "@/lib/database.types";

/**
 * Layer 1 of role enforcement (see docs/ROLES.md):
 *  - refreshes the Supabase session cookie on every request
 *  - redirects signed-out visitors away from /admin, /organizer, /student
 *  - redirects a signed-in user who opens another role's panel to their own
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  const { pathname } = request.nextUrl;
  const required = requiredRoleFor(pathname);
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  const redirect = (to: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    if (to === "/login" && required) url.searchParams.set("next", pathname);
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!required && !isAuthPage) return response;
  if (!authId) return required ? redirect("/login") : response;

  const { data: profile } = await supabase
    .from("users")
    .select("roles(role_name)")
    .eq("auth_id", authId)
    .maybeSingle();
  const role = profile?.roles?.role_name;
  if (!isRoleName(role)) return required ? redirect("/login") : response;

  if (isAuthPage) return redirect(ROLE_HOME[role]);
  if (required !== role) return redirect(ROLE_HOME[role]);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
