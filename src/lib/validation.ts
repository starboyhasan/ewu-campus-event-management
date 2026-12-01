import { z } from "zod";

export const STUDENT_ID_RE = /^[0-9]{4}-[1-3]-[0-9]{2}-[0-9]{3}$/;
export const PHONE_RE = /^\+?[0-9][0-9 -]{6,19}$/;

const optionalText = z.string().trim().optional().or(z.literal(""));
const optionalId = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
  z.number().int().positive().optional(),
);
const requiredId = (msg: string) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number({ error: msg }).int().positive({ error: msg }));

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signupSchema = z
  .object({
    full_name: z.string().trim().min(2, { error: "Name is too short." }).max(120),
    email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
    student_id: z
      .string()
      .trim()
      .regex(STUDENT_ID_RE, { error: "Student ID must look like 2023-1-60-045." })
      .optional()
      .or(z.literal("")),
    dept_id: optionalId,
    password: z.string().min(8, { error: "Password must be at least 8 characters." }),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { error: "Passwords do not match.", path: ["confirm"] });

export const departmentSchema = z.object({
  dept_code: z.string().trim().toUpperCase().regex(/^[A-Z]{2,6}$/, { error: "Use 2–6 capital letters, e.g. CSE." }),
  dept_name: z.string().trim().min(2, { error: "Name is too short." }).max(120),
});

export const categorySchema = z.object({
  category_name: z.string().trim().min(2, { error: "Name is too short." }).max(60),
});

export const venueSchema = z.object({
  venue_name: z.string().trim().min(2, { error: "Name is too short." }).max(120),
  building: z.string().trim().min(1, { error: "Building is required." }).max(60),
  room_no: z.string().trim().min(1, { error: "Room is required." }).max(20),
  capacity: z.coerce.number({ error: "Capacity must be a number." }).int().min(1, { error: "Capacity must be at least 1." }).max(10000),
});

export const clubSchema = z.object({
  club_name: z.string().trim().min(2, { error: "Name is too short." }).max(120),
  description: optionalText,
  advisor_name: optionalText,
  founded_on: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || v >= "1996-01-01", { error: "EWU was founded in 1996." }),
});

export const CLUB_POSITIONS = ["President", "Vice President", "General Secretary", "Treasurer", "Executive", "Member"] as const;

export const clubMemberSchema = z.object({
  club_id: requiredId("Choose a club."),
  user_id: requiredId("Choose a member."),
  position: z.enum(CLUB_POSITIONS),
  joined_on: z.string().min(1, { error: "Choose a date." }),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, { error: "Name is too short." }).max(120),
  phone: z.string().trim().regex(PHONE_RE, { error: "Enter a valid phone number, e.g. +8801711000000." }).optional().or(z.literal("")),
  dept_id: optionalId,
  student_id: z.string().trim().regex(STUDENT_ID_RE, { error: "Student ID must look like 2023-1-60-045." }).optional().or(z.literal("")),
});

export const adminUserSchema = profileSchema.extend({
  role: z.enum(["Admin", "Organizer", "Student"]),
});

export const adminCreateUserSchema = adminUserSchema.extend({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Password must be at least 8 characters." }),
});

export const EVENT_STATUSES = ["Pending", "Approved", "Rejected", "Cancelled", "Completed"] as const;

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, { error: "Title must be at least 3 characters." }).max(160),
    description: optionalText,
    category_id: requiredId("Choose a category."),
    club_id: optionalId,
    venue_id: requiredId("Choose a venue."),
    start_time: z.string().min(1, { error: "Choose a start time." }),
    end_time: z.string().min(1, { error: "Choose an end time." }),
    registration_deadline: z.string().min(1, { error: "Choose a registration deadline." }),
    max_participants: z.coerce.number({ error: "Enter a number." }).int().min(1, { error: "At least 1 participant." }).max(10000),
  })
  .refine((d) => d.end_time > d.start_time, { error: "End time must be after the start time.", path: ["end_time"] })
  .refine((d) => d.registration_deadline <= d.start_time, {
    error: "Deadline must be on or before the start time.",
    path: ["registration_deadline"],
  });

export const adminEventSchema = eventSchema.and(
  z.object({
    organizer_id: requiredId("Choose an organizer."),
    status: z.enum(EVENT_STATUSES),
    rejection_reason: optionalText,
  }),
);

export const announcementSchema = z.object({
  event_id: optionalId,
  title: z.string().trim().min(3, { error: "Title must be at least 3 characters." }).max(160),
  message: z.string().trim().min(3, { error: "Message is too short." }).max(4000),
});

export const feedbackSchema = z.object({
  event_id: requiredId("Choose an event."),
  rating: z.coerce.number().int().min(1, { error: "Pick 1–5 stars." }).max(5, { error: "Pick 1–5 stars." }),
  comment: z.string().trim().max(1000, { error: "Keep it under 1000 characters." }).optional().or(z.literal("")),
});

export const rejectSchema = z.object({
  reason: z.string().trim().min(5, { error: "Please give a short reason (at least 5 characters)." }).max(500),
});
