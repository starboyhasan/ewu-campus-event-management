import {
  categorySchema,
  clubMemberSchema,
  clubSchema,
  departmentSchema,
  venueSchema,
} from "@/lib/validation";

/**
 * Client-safe registry of the simple admin-managed entities.
 * Server actions look up the same keys (see src/app/admin/entity-actions.ts).
 */
export const ENTITY_SCHEMAS = {
  departments: departmentSchema,
  event_categories: categorySchema,
  venues: venueSchema,
  clubs: clubSchema,
  club_members: clubMemberSchema,
} as const;

export type EntityKey = keyof typeof ENTITY_SCHEMAS;

export type FieldConfig = {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "textarea" | "select";
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: { value: string | number; label: string }[];
  /** cannot be changed on edit (e.g. part of a composite key) */
  lockOnEdit?: boolean;
  full?: boolean;
};
