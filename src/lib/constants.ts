import type { ComplaintPriority, ComplaintStatus, UserRole } from "@/types/database";

export const APP_NAME = "Aditya University Hostel Care";
export const INSTITUTION_NAME = "Aditya University";
export const ANTI_RAGGING_HELPLINE = "1800-180-5522";
export const ANTI_RAGGING_EMAIL = "helpline@antiragging.in";

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_TYPE = 4;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const STANDARD_SLA_HOURS = 48;
export const URGENT_SLA_HOURS = 4;

export const ROLE_LABELS: Record<UserRole, string> = {
  student: "Student",
  warden: "Warden",
  staff: "Maintenance Staff",
  admin: "Administrator",
};

export const ROLE_HOME: Record<UserRole, string> = {
  student: "/student",
  warden: "/warden",
  staff: "/staff",
  admin: "/admin",
};

export const STATUS_ORDER: ComplaintStatus[] = [
  "submitted",
  "assigned",
  "in_progress",
  "resolved",
  "closed",
];

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; badgeClass: string; dotClass: string; description: string }
> = {
  submitted: {
    label: "Submitted",
    badgeClass:
      "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    dotClass: "bg-slate-500",
    description: "Complaint received and awaiting assignment.",
  },
  assigned: {
    label: "Assigned",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800",
    dotClass: "bg-blue-600",
    description: "Assigned to a maintenance staff member.",
  },
  in_progress: {
    label: "In Progress",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
    dotClass: "bg-amber-500",
    description: "Work is actively underway.",
  },
  resolved: {
    label: "Resolved",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800",
    dotClass: "bg-emerald-600",
    description: "Marked resolved. Student can rate or reopen.",
  },
  closed: {
    label: "Closed",
    badgeClass:
      "bg-navy/10 text-navy border-navy/20 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700",
    dotClass: "bg-navy dark:bg-slate-400",
    description: "Completed and closed.",
  },
};

export const PRIORITY_META: Record<
  ComplaintPriority,
  { label: string; badgeClass: string; slaLabel: string }
> = {
  low: {
    label: "Low",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    slaLabel: "48h SLA",
  },
  medium: {
    label: "Medium",
    badgeClass:
      "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800",
    slaLabel: "48h SLA",
  },
  high: {
    label: "High",
    badgeClass:
      "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800",
    slaLabel: "48h SLA",
  },
  urgent: {
    label: "Urgent",
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
    slaLabel: "4h SLA",
  },
};

export const EMERGENCY_CONTACTS_PLACEHOLDER = [
  {
    title: "National Anti-Ragging Helpline",
    name: "24×7 Toll-Free (UGC / Anti-Ragging Cell)",
    phone: ANTI_RAGGING_HELPLINE,
    email: ANTI_RAGGING_EMAIL,
    hours: "24 Hours / 7 Days",
    isPrimary: true,
    note: "Immediate assistance for any ragging or harassment incident.",
  },
  {
    title: "Chief Warden (Placeholder)",
    name: "Dr. K. Venkata Rao",
    phone: "+91 90000 00101",
    email: "chiefwarden@adityauniversity.edu.in",
    hours: "24×7 Emergency Duty",
    isPrimary: false,
    note: "Replace placeholder number with official campus contact.",
  },
  {
    title: "Boys Hostel A Warden (Placeholder)",
    name: "Mr. S. Narasimha Murthy",
    phone: "+91 90000 00102",
    email: "warden.bha@adityauniversity.edu.in",
    hours: "8:00 AM – 10:00 PM (On-call night)",
    isPrimary: false,
    note: "Block BH-A office, Ground Floor.",
  },
  {
    title: "Boys Hostel B Warden (Placeholder)",
    name: "Mr. P. Srinivasulu",
    phone: "+91 90000 00103",
    email: "warden.bhb@adityauniversity.edu.in",
    hours: "8:00 AM – 10:00 PM (On-call night)",
    isPrimary: false,
    note: "Block BH-B office, Ground Floor.",
  },
  {
    title: "Girls Hostel A Warden (Placeholder)",
    name: "Mrs. M. Lakshmi Devi",
    phone: "+91 90000 00104",
    email: "warden.gha@adityauniversity.edu.in",
    hours: "24×7 Resident Warden",
    isPrimary: false,
    note: "Block GH-A office, Main Reception.",
  },
  {
    title: "Campus Security Control Room (Placeholder)",
    name: "Security Supervisor Desk",
    phone: "+91 90000 00199",
    email: "security@adityauniversity.edu.in",
    hours: "24 Hours / 7 Days",
    isPrimary: false,
    note: "Main Gate Security Desk.",
  },
];
