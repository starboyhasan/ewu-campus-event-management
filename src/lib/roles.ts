export const ROLES = ["Admin", "Organizer", "Student"] as const;
export type RoleName = (typeof ROLES)[number];

export const ROLE_HOME: Record<RoleName, string> = {
  Admin: "/admin",
  Organizer: "/organizer",
  Student: "/student",
};

export const PANEL_ROLE: Record<string, RoleName> = {
  admin: "Admin",
  organizer: "Organizer",
  student: "Student",
};

export function isRoleName(v: unknown): v is RoleName {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

/** Which role owns a pathname like /admin/users → "Admin"; null for public paths. */
export function requiredRoleFor(pathname: string): RoleName | null {
  const seg = pathname.split("/")[1] ?? "";
  return PANEL_ROLE[seg] ?? null;
}
