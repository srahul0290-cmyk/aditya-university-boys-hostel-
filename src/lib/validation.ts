import { z } from "zod";

export const rollNumberSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(6, "Enter a valid university roll number")
  .max(20, "Roll number is too long")
  .regex(/^[A-Z0-9-]+$/, "Roll number can only contain letters, numbers, and hyphens");

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z.object({
  roll_number: rollNumberSchema,
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit phone number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
});

export const createComplaintSchema = z.object({
  category_id: z.string().min(1, "Please select a category"),
  block_id: z.string().min(1, "Please select a hostel block"),
  room_id: z.string().optional().nullable(),
  room_label: z.string().trim().min(1, "Please select or enter your room number").max(40),
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(160, "Title must be 160 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the issue in at least 10 characters")
    .max(4000, "Description is too long"),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  hide_identity: z.boolean().default(false),
  is_safety_emergency: z.boolean().default(false),
});

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment must be 2000 characters or fewer"),
  is_internal: z.boolean().default(false),
});

export const assignStaffSchema = z.object({
  staff_id: z.string().min(1, "Select a maintenance staff member"),
  note: z.string().trim().max(500).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(["submitted", "assigned", "in_progress", "resolved", "closed"]),
  note: z.string().trim().max(1000).optional(),
});

export const reopenComplaintSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please explain why you are reopening this complaint")
    .max(1000),
});

export const rateComplaintSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().trim().max(1000).optional(),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number")
    .or(z.literal("")),
});

export const createBlockSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(12),
  name: z.string().trim().min(3).max(100),
  gender: z.enum(["boys", "girls", "co-ed"]),
  total_floors: z.coerce.number().int().min(1).max(30),
  warden_contact_name: z.string().trim().min(2).max(100),
  warden_contact_phone: z.string().trim().min(8).max(20),
  warden_contact_email: z.string().trim().email(),
});

export const createRoomSchema = z.object({
  block_id: z.string().min(1),
  room_number: z.string().trim().min(1).max(16),
  floor: z.coerce.number().int().min(0).max(30),
  capacity: z.coerce.number().int().min(1).max(12),
});

export const createCategorySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]+$/, "Use lowercase letters, numbers, and underscores only"),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).default(""),
  default_sla_hours: z.coerce.number().int().min(1).max(720),
  route_to_admin_only: z.boolean().default(false),
});

export const createRollNumberSchema = z.object({
  roll_number: rollNumberSchema,
  full_name: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(40),
  year_of_study: z.coerce.number().int().min(1).max(6),
  assigned_block_id: z.string().optional().nullable(),
});

export const updateUserSchema = z.object({
  role: z.enum(["student", "warden", "staff", "admin"]),
  block_id: z.string().optional().nullable(),
  staff_specialty: z.string().trim().max(80).optional().nullable(),
  is_active: z.boolean(),
});
