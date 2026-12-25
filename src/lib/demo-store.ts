import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  ApprovedRollNumber,
  Complaint,
  ComplaintAttachment,
  ComplaintCategory,
  ComplaintComment,
  ComplaintStatusHistory,
  HostelBlock,
  NotificationItem,
  Profile,
  Room,
} from "@/types/database";

/**
 * DEVELOPMENT-ONLY local persistent store (used ONLY when DEV_DEMO_MODE=true
 * and NODE_ENV !== 'production'). Mirrors the exact PostgreSQL schema so every
 * role, RLS rule, privacy mask, escalation, and upload works before connecting
 * a live Supabase project.
 */

export interface DemoUserRecord {
  profile: Profile;
  passwordHash: string;
  wardenBlockIds: string[];
}

export interface DemoDatabase {
  seq: number;
  hostel_blocks: HostelBlock[];
  rooms: Room[];
  categories: ComplaintCategory[];
  approved_roll_numbers: ApprovedRollNumber[];
  users: DemoUserRecord[];
  complaints: Complaint[];
  attachments: ComplaintAttachment[];
  comments: ComplaintComment[];
  history: ComplaintStatusHistory[];
  notifications: NotificationItem[];
}

const DEMO_DIR = path.join(process.cwd(), ".demo-data");
const STORE_PATH = path.join(DEMO_DIR, "store.json");
export const DEMO_MEDIA_DIR = path.join(DEMO_DIR, "media");

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600000).toISOString();
}

function hoursFrom(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3600000).toISOString();
}

function createInitialSeed(): DemoDatabase {
  const blockBha: HostelBlock = {
    id: "blk-bha",
    code: "BH-A",
    name: "Boys Hostel Block A (Godavari)",
    gender: "boys",
    total_floors: 4,
    warden_contact_name: "Mr. S. Narasimha Murthy (Placeholder)",
    warden_contact_phone: "+91 90000 00102",
    warden_contact_email: "warden.bha@adityauniversity.edu.in",
    is_active: true,
    created_at: hoursAgo(720),
  };
  const blockBhb: HostelBlock = {
    id: "blk-bhb",
    code: "BH-B",
    name: "Boys Hostel Block B (Krishna)",
    gender: "boys",
    total_floors: 4,
    warden_contact_name: "Mr. P. Srinivasulu (Placeholder)",
    warden_contact_phone: "+91 90000 00103",
    warden_contact_email: "warden.bhb@adityauniversity.edu.in",
    is_active: true,
    created_at: hoursAgo(720),
  };
  const blockGha: HostelBlock = {
    id: "blk-gha",
    code: "GH-A",
    name: "Girls Hostel Block A (Padmavathi)",
    gender: "girls",
    total_floors: 4,
    warden_contact_name: "Mrs. M. Lakshmi Devi (Placeholder)",
    warden_contact_phone: "+91 90000 00104",
    warden_contact_email: "warden.gha@adityauniversity.edu.in",
    is_active: true,
    created_at: hoursAgo(720),
  };

  const blocks = [blockBha, blockBhb, blockGha];
  const rooms: Room[] = [];
  const roomNumbers = [
    ["101", 1], ["102", 1], ["103", 1], ["104", 1],
    ["201", 2], ["202", 2], ["203", 2], ["204", 2],
    ["301", 3], ["302", 3], ["303", 3], ["304", 3],
    ["401", 4], ["402", 4],
  ] as const;

  for (const b of blocks) {
    for (const [rn, fl] of roomNumbers) {
      rooms.push({
        id: `rm-${b.code.toLowerCase()}-${rn}`,
        block_id: b.id,
        room_number: rn,
        floor: fl,
        capacity: 4,
        is_active: true,
      });
    }
  }

  const categories: ComplaintCategory[] = [
    { id: "cat-elec", slug: "electrical", name: "Electrical", description: "Fans, lights, sockets, switches, power cuts, and wiring faults.", default_sla_hours: 48, route_to_admin_only: false, icon: "zap", is_active: true, sort_order: 1 },
    { id: "cat-plumb", slug: "plumbing", name: "Plumbing", description: "Water leakage, taps, flush tanks, showers, geysers, and drains.", default_sla_hours: 48, route_to_admin_only: false, icon: "droplets", is_active: true, sort_order: 2 },
    { id: "cat-mess", slug: "food_mess", name: "Food / Mess", description: "Food quality, hygiene, drinking water, menu issues, and dining hall.", default_sla_hours: 48, route_to_admin_only: false, icon: "utensils", is_active: true, sort_order: 3 },
    { id: "cat-clean", slug: "cleanliness", name: "Cleanliness", description: "Room, corridor, washroom housekeeping, garbage disposal, and pest control.", default_sla_hours: 48, route_to_admin_only: false, icon: "sparkles", is_active: true, sort_order: 4 },
    { id: "cat-wifi", slug: "wifi", name: "Wi-Fi / Network", description: "Internet outages, slow speed, dead zones, and router issues.", default_sla_hours: 48, route_to_admin_only: false, icon: "wifi", is_active: true, sort_order: 5 },
    { id: "cat-furn", slug: "furniture", name: "Furniture", description: "Beds, mattresses, study tables, chairs, wardrobes, doors, and locks.", default_sla_hours: 48, route_to_admin_only: false, icon: "armchair", is_active: true, sort_order: 6 },
    { id: "cat-sec", slug: "security", name: "Security", description: "CCTV, perimeter lighting, unauthorized entry, and gate concerns.", default_sla_hours: 4, route_to_admin_only: false, icon: "shield", is_active: true, sort_order: 7 },
    { id: "cat-rag", slug: "ragging_safety", name: "Ragging & Safety", description: "Ragging, harassment, bullying, or immediate safety threat — goes straight to Admin.", default_sla_hours: 4, route_to_admin_only: true, icon: "shield-alert", is_active: true, sort_order: 8 },
    { id: "cat-other", slug: "other", name: "Other", description: "General hostel issues not listed in other categories.", default_sla_hours: 48, route_to_admin_only: false, icon: "help-circle", is_active: true, sort_order: 9 },
  ];

  // Dev-only demo password hash (Password documented in README for dev only)
  const devPassHash = hashPassword("Aditya@123");

  const now = hoursAgo(500);
  const users: DemoUserRecord[] = [
    {
      profile: {
        id: "usr-admin-1",
        role: "admin",
        full_name: "Dr. K. Venkata Rao",
        email: "admin@aditya.demo",
        phone: "+91 90000 00101",
        roll_number: null,
        block_id: null,
        room_id: null,
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
    {
      profile: {
        id: "usr-warden-bha",
        role: "warden",
        full_name: "Mr. S. Narasimha Murthy",
        email: "warden.bha@aditya.demo",
        phone: "+91 90000 00102",
        roll_number: null,
        block_id: blockBha.id,
        room_id: null,
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [blockBha.id],
    },
    {
      profile: {
        id: "usr-warden-gha",
        role: "warden",
        full_name: "Mrs. M. Lakshmi Devi",
        email: "warden.gha@aditya.demo",
        phone: "+91 90000 00104",
        roll_number: null,
        block_id: blockGha.id,
        room_id: null,
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [blockGha.id],
    },
    {
      profile: {
        id: "usr-staff-elec",
        role: "staff",
        full_name: "Ramesh Babu",
        email: "staff.elec@aditya.demo",
        phone: "+91 90000 00201",
        roll_number: null,
        block_id: null,
        room_id: null,
        staff_specialty: "Electrical & AC",
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
    {
      profile: {
        id: "usr-staff-plumb",
        role: "staff",
        full_name: "Suresh Kumar",
        email: "staff.plumb@aditya.demo",
        phone: "+91 90000 00202",
        roll_number: null,
        block_id: null,
        room_id: null,
        staff_specialty: "Plumbing & Water",
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
    {
      profile: {
        id: "usr-staff-it",
        role: "staff",
        full_name: "Prasad Naik",
        email: "staff.wifi@aditya.demo",
        phone: "+91 90000 00203",
        roll_number: null,
        block_id: null,
        room_id: null,
        staff_specialty: "Wi-Fi & Network",
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
    {
      profile: {
        id: "usr-student-1",
        role: "student",
        full_name: "Aarav Reddy",
        email: "student1@aditya.demo",
        phone: "+91 98480 11101",
        roll_number: "24A91A0501",
        block_id: blockBha.id,
        room_id: "rm-bh-a-204",
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
    {
      profile: {
        id: "usr-student-2",
        role: "student",
        full_name: "Ananya Sharma",
        email: "student2@aditya.demo",
        phone: "+91 98480 11103",
        roll_number: "24A91A0503",
        block_id: blockGha.id,
        room_id: "rm-gh-a-302",
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      passwordHash: devPassHash,
      wardenBlockIds: [],
    },
  ];

  const approvedRollNumbers: ApprovedRollNumber[] = [
    { id: "rn-1", roll_number: "24A91A0501", full_name: "Aarav Reddy", department: "CSE", year_of_study: 2, assigned_block_id: blockBha.id, assigned_room_id: "rm-bh-a-204", is_claimed: true, claimed_by: "usr-student-1", created_by: "usr-admin-1", created_at: now },
    { id: "rn-2", roll_number: "24A91A0502", full_name: "Sai Kiran Kumar", department: "CSE", year_of_study: 2, assigned_block_id: blockBha.id, assigned_room_id: "rm-bh-a-201", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-3", roll_number: "24A91A0503", full_name: "Ananya Sharma", department: "IT", year_of_study: 2, assigned_block_id: blockGha.id, assigned_room_id: "rm-gh-a-302", is_claimed: true, claimed_by: "usr-student-2", created_by: "usr-admin-1", created_at: now },
    { id: "rn-4", roll_number: "24A91A0504", full_name: "Harsha Vardhan", department: "ECE", year_of_study: 3, assigned_block_id: blockBhb.id, assigned_room_id: "rm-bh-b-102", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-5", roll_number: "24A91A0505", full_name: "Divya Sri", department: "AI & ML", year_of_study: 1, assigned_block_id: blockGha.id, assigned_room_id: "rm-gh-a-104", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-6", roll_number: "24A91A0506", full_name: "Karthikeya Rao", department: "EEE", year_of_study: 2, assigned_block_id: blockBha.id, assigned_room_id: "rm-bh-a-301", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-7", roll_number: "24A91A0507", full_name: "Sneha Latha", department: "CSE", year_of_study: 3, assigned_block_id: blockGha.id, assigned_room_id: "rm-gh-a-202", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-8", roll_number: "24A91A0508", full_name: "Vamsi Krishna", department: "MECH", year_of_study: 2, assigned_block_id: blockBhb.id, assigned_room_id: "rm-bh-b-203", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-9", roll_number: "24A91A0509", full_name: "Meghana Chowdary", department: "ECE", year_of_study: 1, assigned_block_id: blockGha.id, assigned_room_id: "rm-gh-a-101", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
    { id: "rn-10", roll_number: "24A91A0510", full_name: "Rohan Varma", department: "CSE", year_of_study: 4, assigned_block_id: blockBhb.id, assigned_room_id: "rm-bh-b-401", is_claimed: false, claimed_by: null, created_by: "usr-admin-1", created_at: now },
  ];

  const c1Time = hoursAgo(2);
  const c2Time = hoursAgo(14);
  const c3Time = hoursAgo(56);
  const c4Time = hoursAgo(7);
  const c5Time = hoursAgo(80);
  const c6Time = hoursAgo(120);
  const c7Time = hoursAgo(3);
  const c8Time = hoursAgo(30);
  const c9Time = hoursAgo(96);
  const c10Time = hoursAgo(18);
  const c11Time = hoursAgo(62);
  const c12Time = hoursAgo(150);

  const complaints: Complaint[] = [
    {
      id: "cmp-1001",
      ticket_id: "AUH-2026-1001",
      student_id: "usr-student-1",
      category_id: "cat-elec",
      block_id: blockBha.id,
      room_id: "rm-bh-a-204",
      room_label: "204",
      title: "Ceiling fan regulator sparking when turned on",
      description: "Since yesterday evening, the wall fan regulator in Room 204 emits a burning smell and small sparks when switched to speed 4. Needs urgent electrical inspection.",
      priority: "urgent",
      status: "in_progress",
      assigned_to: "usr-staff-elec",
      assigned_by: "usr-warden-bha",
      assigned_at: hoursAgo(1.5),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 4,
      sla_due_at: hoursFrom(c1Time, 4),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c1Time,
      updated_at: hoursAgo(0.8),
    },
    {
      id: "cmp-1002",
      ticket_id: "AUH-2026-1002",
      student_id: "usr-student-1",
      category_id: "cat-plumb",
      block_id: blockBha.id,
      room_id: "rm-bh-a-204",
      room_label: "204",
      title: "Continuous water leak under washroom sink",
      description: "The PVC elbow pipe beneath the sink drips continuously and floods the bathroom floor overnight.",
      priority: "high",
      status: "assigned",
      assigned_to: "usr-staff-plumb",
      assigned_by: "usr-warden-bha",
      assigned_at: hoursAgo(10),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c2Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c2Time,
      updated_at: hoursAgo(10),
    },
    {
      id: "cmp-1003",
      ticket_id: "AUH-2026-1003",
      student_id: "usr-student-1",
      category_id: "cat-wifi",
      block_id: blockBha.id,
      room_id: "rm-bh-a-204",
      room_label: "204",
      title: "2nd floor corridor Wi-Fi router dropping every 10 minutes",
      description: "Multiple rooms on BH-A 2nd floor lose Wi-Fi connectivity repeatedly during online coding labs and lectures.",
      priority: "high",
      status: "assigned",
      assigned_to: "usr-staff-it",
      assigned_by: "usr-warden-bha",
      assigned_at: hoursAgo(50),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c3Time, 48),
      is_escalated: true,
      escalated_at: hoursAgo(8),
      escalation_reason: "Auto-escalated: unresolved past 48-hour SLA deadline.",
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c3Time,
      updated_at: hoursAgo(8),
    },
    {
      id: "cmp-1004",
      ticket_id: "AUH-2026-1004",
      student_id: "usr-student-1",
      category_id: "cat-mess",
      block_id: blockBha.id,
      room_id: null,
      room_label: "Dining Hall",
      title: "RO drinking water cooler dispensing lukewarm water",
      description: "The left water cooler inside Boys Hostel A mess hall is not cooling properly and the filter indicator shows red.",
      priority: "medium",
      status: "submitted",
      assigned_to: null,
      assigned_by: null,
      assigned_at: null,
      hide_identity: true,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c4Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c4Time,
      updated_at: c4Time,
    },
    {
      id: "cmp-1005",
      ticket_id: "AUH-2026-1005",
      student_id: "usr-student-1",
      category_id: "cat-furn",
      block_id: blockBha.id,
      room_id: "rm-bh-a-204",
      room_label: "204",
      title: "Wardrobe latch broken and unable to lock",
      description: "The metallic latch on bed #2 wardrobe snapped off. Cannot lock laptop and valuables securely.",
      priority: "medium",
      status: "resolved",
      assigned_to: "usr-staff-elec",
      assigned_by: "usr-warden-bha",
      assigned_at: hoursAgo(70),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c5Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: hoursAgo(22),
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c5Time,
      updated_at: hoursAgo(22),
    },
    {
      id: "cmp-1006",
      ticket_id: "AUH-2026-1006",
      student_id: "usr-student-1",
      category_id: "cat-clean",
      block_id: blockBha.id,
      room_id: "rm-bh-a-201",
      room_label: "201 Corridor",
      title: "Washroom exhaust fan dust & foul smell",
      description: "Corridor common washroom needs deep cleaning and exhaust maintenance.",
      priority: "low",
      status: "closed",
      assigned_to: "usr-staff-plumb",
      assigned_by: "usr-warden-bha",
      assigned_at: hoursAgo(116),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c6Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: hoursAgo(90),
      closed_at: hoursAgo(80),
      reopen_count: 0,
      rating: 5,
      rating_feedback: "Cleaned thoroughly the same afternoon. Thank you!",
      created_at: c6Time,
      updated_at: hoursAgo(80),
    },
    {
      id: "cmp-1007",
      ticket_id: "AUH-2026-1007",
      student_id: "usr-student-2",
      category_id: "cat-rag",
      block_id: blockGha.id,
      room_id: "rm-gh-a-302",
      room_label: "302",
      title: "Late-night verbal harassment near 3rd floor staircase",
      description: "Reporting repeated intimidation by a small group near the east staircase after 10:30 PM. Requesting confidential Admin review and CCTV check.",
      priority: "urgent",
      status: "submitted",
      assigned_to: null,
      assigned_by: null,
      assigned_at: null,
      hide_identity: true,
      is_safety_emergency: true,
      sla_hours: 4,
      sla_due_at: hoursFrom(c7Time, 4),
      is_escalated: true,
      escalated_at: c7Time,
      escalation_reason: "Safety / Anti-Ragging complaint routed directly to Admin.",
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c7Time,
      updated_at: c7Time,
    },
    {
      id: "cmp-1008",
      ticket_id: "AUH-2026-1008",
      student_id: "usr-student-2",
      category_id: "cat-elec",
      block_id: blockGha.id,
      room_id: "rm-gh-a-302",
      room_label: "302",
      title: "Tube light flickering constantly above study desk",
      description: "LED batten light flickers continuously and causes eye strain while studying.",
      priority: "medium",
      status: "assigned",
      assigned_to: "usr-staff-elec",
      assigned_by: "usr-warden-gha",
      assigned_at: hoursAgo(20),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c8Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c8Time,
      updated_at: hoursAgo(20),
    },
    {
      id: "cmp-1009",
      ticket_id: "AUH-2026-1009",
      student_id: "usr-student-2",
      category_id: "cat-plumb",
      block_id: blockGha.id,
      room_id: "rm-gh-a-202",
      room_label: "202",
      title: "Solar water heater hot water stopped on 2nd floor",
      description: "No hot water available in morning hours since 3 days.",
      priority: "high",
      status: "in_progress",
      assigned_to: "usr-staff-plumb",
      assigned_by: "usr-warden-gha",
      assigned_at: hoursAgo(75),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c9Time, 48),
      is_escalated: true,
      escalated_at: hoursAgo(48),
      escalation_reason: "Auto-escalated: unresolved past 48-hour SLA deadline.",
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c9Time,
      updated_at: hoursAgo(12),
    },
    {
      id: "cmp-1010",
      ticket_id: "AUH-2026-1010",
      student_id: "usr-student-2",
      category_id: "cat-sec",
      block_id: blockGha.id,
      room_id: null,
      room_label: "North Corridor",
      title: "Broken corridor night lamp near fire exit",
      description: "The north wing emergency exit corridor is completely dark after 7 PM.",
      priority: "urgent",
      status: "in_progress",
      assigned_to: "usr-staff-elec",
      assigned_by: "usr-warden-gha",
      assigned_at: hoursAgo(16),
      hide_identity: true,
      is_safety_emergency: false,
      sla_hours: 4,
      sla_due_at: hoursFrom(c10Time, 4),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c10Time,
      updated_at: hoursAgo(10),
    },
    {
      id: "cmp-1011",
      ticket_id: "AUH-2026-1011",
      student_id: "usr-student-1",
      category_id: "cat-wifi",
      block_id: blockBhb.id,
      room_id: "rm-bh-b-102",
      room_label: "102",
      title: "LAN wall port dead in reading room",
      description: "Ethernet socket near window seat shows no link signal.",
      priority: "low",
      status: "submitted",
      assigned_to: null,
      assigned_by: null,
      assigned_at: null,
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c11Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: null,
      closed_at: null,
      reopen_count: 0,
      rating: null,
      rating_feedback: null,
      created_at: c11Time,
      updated_at: c11Time,
    },
    {
      id: "cmp-1012",
      ticket_id: "AUH-2026-1012",
      student_id: "usr-student-2",
      category_id: "cat-mess",
      block_id: blockGha.id,
      room_id: null,
      room_label: "GH-A Dining Hall",
      title: "Dinner rice undercooked on Tuesday evening",
      description: "Batch served after 8:15 PM was not properly cooked. Requesting kitchen quality check.",
      priority: "medium",
      status: "closed",
      assigned_to: null,
      assigned_by: "usr-warden-gha",
      assigned_at: hoursAgo(140),
      hide_identity: false,
      is_safety_emergency: false,
      sla_hours: 48,
      sla_due_at: hoursFrom(c12Time, 48),
      is_escalated: false,
      escalated_at: null,
      escalation_reason: null,
      resolved_at: hoursAgo(128),
      closed_at: hoursAgo(120),
      reopen_count: 0,
      rating: 4,
      rating_feedback: "Mess supervisor addressed it next day. Food quality improved.",
      created_at: c12Time,
      updated_at: hoursAgo(120),
    },
  ];

  const comments: ComplaintComment[] = [
    {
      id: "cmt-1",
      complaint_id: "cmp-1001",
      author_id: "usr-warden-bha",
      author_name: "Mr. S. Narasimha Murthy",
      author_role: "warden",
      body: "Marked urgent and assigned to Ramesh Babu (Electrician). Please keep the fan switch turned off until inspected.",
      is_internal: false,
      is_system_event: false,
      created_at: hoursAgo(1.4),
    },
    {
      id: "cmt-2",
      complaint_id: "cmp-1001",
      author_id: "usr-staff-elec",
      author_name: "Ramesh Babu",
      author_role: "staff",
      body: "Inspected the switchboard. Regulator coil is burnt — fetching replacement unit from store now.",
      is_internal: false,
      is_system_event: false,
      created_at: hoursAgo(0.8),
    },
    {
      id: "cmt-3",
      complaint_id: "cmp-1003",
      author_id: null,
      author_name: "System",
      author_role: "system",
      body: "Ticket automatically escalated to Admin (exceeded 48-hour SLA).",
      is_internal: false,
      is_system_event: true,
      created_at: hoursAgo(8),
    },
    {
      id: "cmt-4",
      complaint_id: "cmp-1005",
      author_id: "usr-staff-elec",
      author_name: "Ramesh Babu",
      author_role: "staff",
      body: "Replaced the broken latch with a heavy-duty sliding bolt. Please test and close the ticket.",
      is_internal: false,
      is_system_event: false,
      created_at: hoursAgo(22),
    },
    {
      id: "cmt-5",
      complaint_id: "cmp-1007",
      author_id: null,
      author_name: "System",
      author_role: "system",
      body: "Ragging & Safety complaint bypassed routine queue and routed directly to Hostel Administrator.",
      is_internal: false,
      is_system_event: true,
      created_at: c7Time,
    },
  ];

  const history: ComplaintStatusHistory[] = [
    { id: "h-1", complaint_id: "cmp-1001", from_status: null, to_status: "submitted", changed_by: "usr-student-1", changed_by_name: "Aarav Reddy", note: "Complaint submitted.", created_at: c1Time },
    { id: "h-2", complaint_id: "cmp-1001", from_status: "submitted", to_status: "assigned", changed_by: "usr-warden-bha", changed_by_name: "Mr. S. Narasimha Murthy", note: "Assigned to Ramesh Babu.", created_at: hoursAgo(1.5) },
    { id: "h-3", complaint_id: "cmp-1001", from_status: "assigned", to_status: "in_progress", changed_by: "usr-staff-elec", changed_by_name: "Ramesh Babu", note: "Started regulator inspection.", created_at: hoursAgo(0.8) },
    { id: "h-4", complaint_id: "cmp-1005", from_status: null, to_status: "submitted", changed_by: "usr-student-1", changed_by_name: "Aarav Reddy", note: "Complaint submitted.", created_at: c5Time },
    { id: "h-5", complaint_id: "cmp-1005", from_status: "submitted", to_status: "assigned", changed_by: "usr-warden-bha", changed_by_name: "Mr. S. Narasimha Murthy", note: "Assigned to Ramesh Babu.", created_at: hoursAgo(70) },
    { id: "h-6", complaint_id: "cmp-1005", from_status: "assigned", to_status: "in_progress", changed_by: "usr-staff-elec", changed_by_name: "Ramesh Babu", note: "Procured replacement latch.", created_at: hoursAgo(30) },
    { id: "h-7", complaint_id: "cmp-1005", from_status: "in_progress", to_status: "resolved", changed_by: "usr-staff-elec", changed_by_name: "Ramesh Babu", note: "Latch replaced and tested.", created_at: hoursAgo(22) },
    { id: "h-8", complaint_id: "cmp-1006", from_status: null, to_status: "submitted", changed_by: "usr-student-1", changed_by_name: "Aarav Reddy", note: "Complaint submitted.", created_at: c6Time },
    { id: "h-9", complaint_id: "cmp-1006", from_status: "in_progress", to_status: "resolved", changed_by: "usr-staff-plumb", changed_by_name: "Suresh Kumar", note: "Deep cleaning complete.", created_at: hoursAgo(90) },
    { id: "h-10", complaint_id: "cmp-1006", from_status: "resolved", to_status: "closed", changed_by: "usr-student-1", changed_by_name: "Aarav Reddy", note: "Rated 5/5 stars and closed.", created_at: hoursAgo(80) },
    { id: "h-11", complaint_id: "cmp-1007", from_status: null, to_status: "submitted", changed_by: "usr-student-2", changed_by_name: "Confidential", note: "Safety / Ragging complaint routed directly to Admin.", created_at: c7Time },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "ntf-1",
      user_id: "usr-student-1",
      complaint_id: "cmp-1001",
      ticket_id: "AUH-2026-1001",
      type: "status_changed",
      title: "Ticket AUH-2026-1001 is In Progress",
      message: "Ramesh Babu started working on your fan regulator issue in Room 204.",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: hoursAgo(0.8),
    },
    {
      id: "ntf-2",
      user_id: "usr-student-1",
      complaint_id: "cmp-1005",
      ticket_id: "AUH-2026-1005",
      type: "status_changed",
      title: "Ready to Rate: AUH-2026-1005",
      message: "Your wardrobe latch issue was marked Resolved. Please rate the fix or reopen if needed.",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: hoursAgo(22),
    },
    {
      id: "ntf-3",
      user_id: "usr-admin-1",
      complaint_id: "cmp-1007",
      ticket_id: "AUH-2026-1007",
      type: "safety_alert",
      title: "URGENT Safety / Ragging Alert: AUH-2026-1007",
      message: "New confidential Ragging & Safety report in Girls Hostel Block A (GH-A). Immediate Admin review required.",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: c7Time,
    },
    {
      id: "ntf-4",
      user_id: "usr-admin-1",
      complaint_id: "cmp-1003",
      ticket_id: "AUH-2026-1003",
      type: "escalated",
      title: "Auto-Escalated: AUH-2026-1003",
      message: "2nd floor corridor Wi-Fi issue exceeded its 48-hour SLA deadline.",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: hoursAgo(8),
    },
    {
      id: "ntf-5",
      user_id: "usr-warden-bha",
      complaint_id: "cmp-1004",
      ticket_id: "AUH-2026-1004",
      type: "complaint_created",
      title: "New Complaint: AUH-2026-1004",
      message: "Anonymous Student reported RO drinking water cooler issue in Dining Hall.",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: c4Time,
    },
    {
      id: "ntf-6",
      user_id: "usr-staff-elec",
      complaint_id: "cmp-1001",
      ticket_id: "AUH-2026-1001",
      type: "assigned",
      title: "New Urgent Task: AUH-2026-1001",
      message: "Ceiling fan regulator sparking in BH-A Room 204 (4h SLA).",
      is_read: false,
      email_sent: false,
      email_sent_at: null,
      created_at: hoursAgo(1.5),
    },
  ];

  return {
    seq: 1013,
    hostel_blocks: blocks,
    rooms,
    categories,
    approved_roll_numbers: approvedRollNumbers,
    users,
    complaints,
    attachments: [],
    comments,
    history,
    notifications,
  };
}

function ensureDirs() {
  if (!fs.existsSync(DEMO_DIR)) fs.mkdirSync(DEMO_DIR, { recursive: true });
  if (!fs.existsSync(DEMO_MEDIA_DIR)) fs.mkdirSync(DEMO_MEDIA_DIR, { recursive: true });
}

export function readDemoDb(): DemoDatabase {
  ensureDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createInitialSeed();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  return JSON.parse(raw) as DemoDatabase;
}

export function writeDemoDb(db: DemoDatabase): void {
  ensureDirs();
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

export function mutateDemoDb<T>(fn: (db: DemoDatabase) => T): T {
  const db = readDemoDb();
  const result = fn(db);
  writeDemoDb(db);
  return result;
}
