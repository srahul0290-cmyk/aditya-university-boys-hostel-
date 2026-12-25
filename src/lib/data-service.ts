import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { SessionContext } from "@/lib/auth";
import {
  DEMO_MEDIA_DIR,
  mutateDemoDb,
  readDemoDb,
  type DemoDatabase,
} from "@/lib/demo-store";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmailNotification } from "@/lib/email";
import type {
  ApprovedRollNumber,
  AttachmentType,
  Complaint,
  ComplaintAttachment,
  ComplaintCategory,
  ComplaintComment,
  ComplaintDetailPayload,
  ComplaintPriority,
  ComplaintStatus,
  ComplaintView,
  HostelBlock,
  NotificationItem,
  NotificationType,
  Profile,
  Room,
  UserRole,
} from "@/types/database";

// -----------------------------------------------------------------------------
// Shared RBAC & Privacy Helpers
// -----------------------------------------------------------------------------

function canAccessDemoComplaint(session: SessionContext, c: Complaint): boolean {
  const { role, id } = session.profile;
  if (role === "admin") return true;
  if (role === "student") return c.student_id === id;
  if (role === "staff") return c.assigned_to === id;
  if (role === "warden") {
    if (c.is_safety_emergency) return false;
    return session.wardenBlockIds.includes(c.block_id);
  }
  return false;
}

function buildComplaintView(
  db: DemoDatabase,
  session: SessionContext,
  c: Complaint
): ComplaintView {
  const student = db.users.find((u) => u.profile.id === c.student_id)?.profile;
  const cat = db.categories.find((x) => x.id === c.category_id);
  const block = db.hostel_blocks.find((x) => x.id === c.block_id);
  const staff = c.assigned_to
    ? db.users.find((u) => u.profile.id === c.assigned_to)?.profile
    : undefined;

  const shouldMask =
    c.hide_identity &&
    session.profile.role !== "admin" &&
    session.profile.id !== c.student_id;

  return {
    id: c.id,
    ticket_id: c.ticket_id,
    student_id: shouldMask ? null : c.student_id,
    student_name: shouldMask ? "Anonymous Student" : (student?.full_name ?? "Student"),
    student_roll_number: shouldMask ? null : (student?.roll_number ?? null),
    student_phone: shouldMask ? null : (student?.phone ?? null),
    student_email: shouldMask ? null : (student?.email ?? null),
    identity_masked: shouldMask,
    category_id: c.category_id,
    category_name: cat?.name ?? "Other",
    category_slug: cat?.slug ?? "other",
    block_id: c.block_id,
    block_code: block?.code ?? "—",
    block_name: block?.name ?? "—",
    room_id: c.room_id,
    room_label: c.room_label,
    title: c.title,
    description: c.description,
    priority: c.priority,
    status: c.status,
    assigned_to: c.assigned_to,
    assigned_by: c.assigned_by,
    assigned_at: c.assigned_at,
    hide_identity: c.hide_identity,
    is_safety_emergency: c.is_safety_emergency,
    sla_hours: c.sla_hours,
    sla_due_at: c.sla_due_at,
    is_escalated: c.is_escalated,
    escalated_at: c.escalated_at,
    escalation_reason: c.escalation_reason,
    resolved_at: c.resolved_at,
    closed_at: c.closed_at,
    reopen_count: c.reopen_count,
    rating: c.rating,
    rating_feedback: c.rating_feedback,
    created_at: c.created_at,
    updated_at: c.updated_at,
    assigned_staff_name: staff?.full_name ?? null,
    assigned_staff_specialty: staff?.staff_specialty ?? null,
    attachment_count: db.attachments.filter((a) => a.complaint_id === c.id).length,
    comment_count: db.comments.filter(
      (cm) =>
        cm.complaint_id === c.id &&
        (!cm.is_internal || session.profile.role !== "student")
    ).length,
  };
}

async function emitNotification(
  session: SessionContext,
  opts: {
    userId: string;
    recipientEmail?: string;
    complaintId?: string | null;
    ticketId?: string | null;
    type: NotificationType;
    title: string;
    message: string;
    ctaPath?: string;
  }
) {
  let emailSent = false;
  if (opts.recipientEmail) {
    emailSent = await sendEmailNotification({
      to: opts.recipientEmail,
      subject: opts.title,
      heading: opts.title,
      body: opts.message,
      ctaLabel: opts.complaintId ? "View Complaint Ticket" : "Open Portal",
      ctaPath: opts.ctaPath ?? (opts.complaintId ? `/complaints/${opts.complaintId}` : "/login"),
    });
  }

  const now = new Date().toISOString();
  if (session.mode === "demo") {
    mutateDemoDb((db) => {
      db.notifications.unshift({
        id: `ntf-${crypto.randomBytes(4).toString("hex")}`,
        user_id: opts.userId,
        complaint_id: opts.complaintId ?? null,
        ticket_id: opts.ticketId ?? null,
        type: opts.type,
        title: opts.title,
        message: opts.message,
        is_read: false,
        email_sent: emailSent,
        email_sent_at: emailSent ? now : null,
        created_at: now,
      });
    });
    return;
  }

  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: opts.userId,
    complaint_id: opts.complaintId ?? null,
    type: opts.type,
    title: opts.title,
    message: opts.message,
    email_sent: emailSent,
    email_sent_at: emailSent ? now : null,
  });
}

// -----------------------------------------------------------------------------
// Reference Catalogs (Blocks, Rooms, Categories, Staff Directory)
// -----------------------------------------------------------------------------

export async function getHostelBlocks(session?: SessionContext | null): Promise<HostelBlock[]> {
  if (!session || session.mode === "demo") {
    const db = readDemoDb();
    return session?.profile.role === "admin"
      ? db.hostel_blocks
      : db.hostel_blocks.filter((b) => b.is_active);
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("hostel_blocks")
    .select("*")
    .order("code");
  return (data ?? []) as HostelBlock[];
}

export async function getRooms(session: SessionContext, blockId?: string): Promise<Room[]> {
  if (session.mode === "demo") {
    const db = readDemoDb();
    return db.rooms.filter(
      (r) =>
        (session.profile.role === "admin" || r.is_active) &&
        (!blockId || r.block_id === blockId)
    );
  }
  const supabase = await createSupabaseServer();
  let query = supabase.from("rooms").select("*").order("room_number");
  if (blockId) query = query.eq("block_id", blockId);
  const { data } = await query;
  return (data ?? []) as Room[];
}

export async function getCategories(session: SessionContext): Promise<ComplaintCategory[]> {
  if (session.mode === "demo") {
    const db = readDemoDb();
    return db.categories
      .filter((c) => session.profile.role === "admin" || c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("complaint_categories")
    .select("*")
    .order("sort_order");
  return (data ?? []) as ComplaintCategory[];
}

export async function getStaffDirectory(session: SessionContext): Promise<Profile[]> {
  if (!["admin", "warden"].includes(session.profile.role)) return [];
  if (session.mode === "demo") {
    const db = readDemoDb();
    return db.users
      .map((u) => u.profile)
      .filter((p) => p.role === "staff" && p.is_active);
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "staff")
    .eq("is_active", true)
    .order("full_name");
  return (data ?? []) as Profile[];
}

// -----------------------------------------------------------------------------
// Complaints Read
// -----------------------------------------------------------------------------

export interface ComplaintFilters {
  search?: string;
  status?: ComplaintStatus | "all";
  priority?: ComplaintPriority | "all";
  categoryId?: string | "all";
  blockId?: string | "all";
  escalatedOnly?: boolean;
  safetyOnly?: boolean;
}

export async function listComplaints(
  session: SessionContext,
  filters: ComplaintFilters = {}
): Promise<ComplaintView[]> {
  let rows: ComplaintView[] = [];

  if (session.mode === "demo") {
    const db = readDemoDb();
    rows = db.complaints
      .filter((c) => canAccessDemoComplaint(session, c))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((c) => buildComplaintView(db, session, c));
  } else {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.rpc("get_masked_complaints");
    rows = ((data ?? []) as ComplaintView[]).map((r) => ({
      ...r,
      attachment_count: r.attachment_count ?? 0,
      comment_count: r.comment_count ?? 0,
    }));
  }

  return rows.filter((c) => {
    if (filters.status && filters.status !== "all" && c.status !== filters.status) return false;
    if (filters.priority && filters.priority !== "all" && c.priority !== filters.priority) return false;
    if (filters.categoryId && filters.categoryId !== "all" && c.category_id !== filters.categoryId) return false;
    if (filters.blockId && filters.blockId !== "all" && c.block_id !== filters.blockId) return false;
    if (filters.escalatedOnly && !c.is_escalated) return false;
    if (filters.safetyOnly && !c.is_safety_emergency) return false;
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const hay = [
        c.ticket_id,
        c.title,
        c.description,
        c.room_label,
        c.block_code,
        c.category_name,
        c.student_name,
        c.student_roll_number ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getComplaintDetail(
  session: SessionContext,
  complaintId: string
): Promise<ComplaintDetailPayload | null> {
  if (session.mode === "demo") {
    const db = readDemoDb();
    const c = db.complaints.find((x) => x.id === complaintId || x.ticket_id === complaintId);
    if (!c || !canAccessDemoComplaint(session, c)) return null;

    const complaint = buildComplaintView(db, session, c);
    const attachments: ComplaintAttachment[] = db.attachments
      .filter((a) => a.complaint_id === c.id)
      .map((a) => ({
        ...a,
        signed_url: `/api/complaints/${c.id}/attachments/${a.id}`,
      }));
    const comments: ComplaintComment[] = db.comments
      .filter(
        (cm) =>
          cm.complaint_id === c.id &&
          (!cm.is_internal || session.profile.role !== "student")
      )
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const history = db.history
      .filter((h) => h.complaint_id === c.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const role = session.profile.role;
    const isOwner = c.student_id === session.profile.id;
    return {
      complaint,
      attachments,
      comments,
      history,
      canAssign: role === "admin" || (role === "warden" && !c.is_safety_emergency),
      canUpdateStatus:
        role === "admin" ||
        (role === "warden" && !c.is_safety_emergency) ||
        (role === "staff" && c.assigned_to === session.profile.id),
      canUploadProof:
        role === "admin" ||
        (role === "staff" && c.assigned_to === session.profile.id),
      canAddInternalNote: role !== "student",
      canReopen: isOwner && (c.status === "resolved" || c.status === "closed"),
      canRate: isOwner && (c.status === "resolved" || c.status === "closed") && c.rating === null,
      canClose:
        (isOwner && c.status === "resolved") ||
        (role === "admin" && c.status !== "closed"),
    };
  }

  // Supabase mode
  const supabase = await createSupabaseServer();
  const { data: list } = await supabase.rpc("get_masked_complaints");
  const matched = ((list ?? []) as ComplaintView[]).find(
    (x) => x.id === complaintId || x.ticket_id === complaintId
  );
  if (!matched) return null;

  const [attRes, cmtRes, histRes] = await Promise.all([
    supabase
      .from("complaint_attachments")
      .select("*")
      .eq("complaint_id", matched.id)
      .order("created_at"),
    supabase
      .from("complaint_comments")
      .select("*")
      .eq("complaint_id", matched.id)
      .order("created_at"),
    supabase
      .from("complaint_status_history")
      .select("*")
      .eq("complaint_id", matched.id)
      .order("created_at"),
  ]);

  const attachments: ComplaintAttachment[] = (attRes.data ?? []).map((a) => ({
    ...(a as ComplaintAttachment),
    signed_url: `/api/complaints/${matched.id}/attachments/${a.id}`,
  }));
  const comments: ComplaintComment[] = (cmtRes.data ?? []).map((cm) => ({
    id: cm.id,
    complaint_id: cm.complaint_id,
    author_id: cm.author_id,
    author_name: cm.is_system_event
      ? "System"
      : matched.identity_masked && cm.author_role === "student"
        ? "Anonymous Student"
        : cm.author_role === "student"
          ? matched.student_name
          : cm.author_role.toUpperCase(),
    author_role: cm.author_role,
    body: cm.body,
    is_internal: cm.is_internal,
    is_system_event: cm.is_system_event,
    created_at: cm.created_at,
  }));
  const history = (histRes.data ?? []).map((h) => ({
    id: h.id,
    complaint_id: h.complaint_id,
    from_status: h.from_status,
    to_status: h.to_status,
    changed_by: h.changed_by,
    changed_by_name: h.changed_by === session.profile.id ? session.profile.full_name : "Staff / System",
    note: h.note,
    created_at: h.created_at,
  }));

  const role = session.profile.role;
  const isOwner = matched.student_id === session.profile.id;
  return {
    complaint: matched,
    attachments,
    comments,
    history,
    canAssign: role === "admin" || (role === "warden" && !matched.is_safety_emergency),
    canUpdateStatus:
      role === "admin" ||
      (role === "warden" && !matched.is_safety_emergency) ||
      (role === "staff" && matched.assigned_to === session.profile.id),
    canUploadProof:
      role === "admin" ||
      (role === "staff" && matched.assigned_to === session.profile.id),
    canAddInternalNote: role !== "student",
    canReopen: isOwner && (matched.status === "resolved" || matched.status === "closed"),
    canRate: isOwner && (matched.status === "resolved" || matched.status === "closed") && matched.rating === null,
    canClose:
      (isOwner && matched.status === "resolved") ||
      (role === "admin" && matched.status !== "closed"),
  };
}

// -----------------------------------------------------------------------------
// Complaints Write
// -----------------------------------------------------------------------------

export async function createComplaint(
  session: SessionContext,
  input: {
    category_id: string;
    block_id: string;
    room_id?: string | null;
    room_label: string;
    title: string;
    description: string;
    priority: ComplaintPriority;
    hide_identity: boolean;
    is_safety_emergency: boolean;
  }
): Promise<Complaint> {
  if (session.mode === "demo") {
    const { complaint, notifyTargets } = mutateDemoDb((db) => {
      const cat = db.categories.find((c) => c.id === input.category_id);
      if (!cat) throw new Error("Selected category does not exist.");
      const blk = db.hostel_blocks.find((b) => b.id === input.block_id);
      if (!blk) throw new Error("Selected hostel block does not exist.");

      const isSafety = Boolean(cat.route_to_admin_only || input.is_safety_emergency);
      const effectivePriority: ComplaintPriority = isSafety ? "urgent" : input.priority;
      const slaHours = isSafety || effectivePriority === "urgent" ? 4 : cat.default_sla_hours || 48;
      const now = new Date().toISOString();
      const ticketSeq = db.seq++;
      const ticketId = `AUH-${new Date().getFullYear()}-${String(ticketSeq).padStart(4, "0")}`;

      const complaintObj: Complaint = {
        id: `cmp-${crypto.randomBytes(5).toString("hex")}`,
        ticket_id: ticketId,
        student_id: session.profile.id,
        category_id: cat.id,
        block_id: blk.id,
        room_id: input.room_id || null,
        room_label: input.room_label,
        title: input.title,
        description: input.description,
        priority: effectivePriority,
        status: "submitted",
        assigned_to: null,
        assigned_by: null,
        assigned_at: null,
        hide_identity: input.hide_identity,
        is_safety_emergency: isSafety,
        sla_hours: slaHours,
        sla_due_at: new Date(Date.now() + slaHours * 3600000).toISOString(),
        is_escalated: isSafety,
        escalated_at: isSafety ? now : null,
        escalation_reason: isSafety
          ? "Safety / Anti-Ragging complaint routed directly to Admin."
          : null,
        resolved_at: null,
        closed_at: null,
        reopen_count: 0,
        rating: null,
        rating_feedback: null,
        created_at: now,
        updated_at: now,
      };
      db.complaints.unshift(complaintObj);

      db.history.push({
        id: `h-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: complaintObj.id,
        from_status: null,
        to_status: "submitted",
        changed_by: session.profile.id,
        changed_by_name: input.hide_identity ? "Confidential Student" : session.profile.full_name,
        note: isSafety
          ? "Safety / Ragging complaint routed directly to Admin."
          : "Complaint submitted.",
        created_at: now,
      });

      if (isSafety) {
        db.comments.push({
          id: `cmt-${crypto.randomBytes(4).toString("hex")}`,
          complaint_id: complaintObj.id,
          author_id: null,
          author_name: "System",
          author_role: "system",
          body: "Safety / Anti-Ragging complaint bypassed routine warden queue and routed directly to Admin.",
          is_internal: false,
          is_system_event: true,
          created_at: now,
        });
      }

      const targets = isSafety
        ? db.users.filter((u) => u.profile.role === "admin" && u.profile.is_active).map((u) => u.profile)
        : db.users
            .filter(
              (u) =>
                u.profile.is_active &&
                (u.profile.role === "admin" ||
                  (u.profile.role === "warden" && u.wardenBlockIds.includes(blk.id)))
            )
            .map((u) => u.profile);

      return { complaint: complaintObj, notifyTargets: targets };
    });

    for (const target of notifyTargets) {
      await emitNotification(session, {
        userId: target.id,
        recipientEmail: target.email,
        complaintId: complaint.id,
        ticketId: complaint.ticket_id,
        type: complaint.is_safety_emergency ? "safety_alert" : "complaint_created",
        title: complaint.is_safety_emergency
          ? `URGENT Safety / Ragging Alert: ${complaint.ticket_id}`
          : `New Complaint: ${complaint.ticket_id}`,
        message: `${complaint.title} (${complaint.hide_identity && target.role !== "admin" ? "Anonymous Student" : "Room " + complaint.room_label})`,
      });
    }

    return complaint;
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("complaints")
    .insert({
      ticket_id: "",
      student_id: session.profile.id,
      category_id: input.category_id,
      block_id: input.block_id,
      room_id: input.room_id || null,
      room_label: input.room_label,
      title: input.title,
      description: input.description,
      priority: input.priority,
      status: "submitted",
      hide_identity: input.hide_identity,
      is_safety_emergency: input.is_safety_emergency,
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(error?.message || "Failed to submit complaint.");

  const admin = createAdminClient();
  const { data: admins } = await admin
    .from("profiles")
    .select("id, email, role")
    .eq("role", "admin")
    .eq("is_active", true);

  for (const adm of admins ?? []) {
    await emitNotification(session, {
      userId: adm.id,
      recipientEmail: adm.email,
      complaintId: data.id,
      ticketId: data.ticket_id,
      type: data.is_safety_emergency ? "safety_alert" : "complaint_created",
      title: data.is_safety_emergency
        ? `URGENT Safety / Ragging Alert: ${data.ticket_id}`
        : `New Complaint: ${data.ticket_id}`,
      message: data.title,
    });
  }

  return data as Complaint;
}

export async function assignStaffToComplaint(
  session: SessionContext,
  complaintId: string,
  staffId: string,
  note?: string
) {
  if (!["admin", "warden"].includes(session.profile.role)) {
    throw new Error("Unauthorized to assign staff.");
  }

  if (session.mode === "demo") {
    const out = mutateDemoDb((db) => {
      const c = db.complaints.find((x) => x.id === complaintId);
      if (!c || !canAccessDemoComplaint(session, c)) {
        throw new Error("Complaint not found or access denied.");
      }
      if (session.profile.role === "warden" && c.is_safety_emergency) {
        throw new Error("Only Admin can handle Ragging & Safety complaints.");
      }
      const staff = db.users.find((u) => u.profile.id === staffId && u.profile.role === "staff");
      if (!staff) throw new Error("Selected staff member not found.");

      const now = new Date().toISOString();
      const prevStatus = c.status;
      c.assigned_to = staffId;
      c.assigned_by = session.profile.id;
      c.assigned_at = now;
      if (c.status === "submitted") c.status = "assigned";
      c.updated_at = now;

      db.history.push({
        id: `h-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        from_status: prevStatus,
        to_status: c.status,
        changed_by: session.profile.id,
        changed_by_name: session.profile.full_name,
        note: note || `Assigned to ${staff.profile.full_name}.`,
        created_at: now,
      });

      const student = db.users.find((u) => u.profile.id === c.student_id)?.profile;
      return { c, staff: staff.profile, student };
    });

    await emitNotification(session, {
      userId: out.staff.id,
      recipientEmail: out.staff.email,
      complaintId: out.c.id,
      ticketId: out.c.ticket_id,
      type: "assigned",
      title: `Task Assigned: ${out.c.ticket_id}`,
      message: `${out.c.title} (Room ${out.c.room_label}). SLA: ${out.c.sla_hours}h.`,
    });

    if (out.student) {
      await emitNotification(session, {
        userId: out.student.id,
        recipientEmail: out.student.email,
        complaintId: out.c.id,
        ticketId: out.c.ticket_id,
        type: "assigned",
        title: `Staff Assigned: ${out.c.ticket_id}`,
        message: `${out.staff.full_name} has been assigned to resolve your complaint.`,
      });
    }
    return out.c;
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("complaints")
    .update({
      assigned_to: staffId,
      assigned_by: session.profile.id,
      assigned_at: new Date().toISOString(),
      status: "assigned",
    })
    .eq("id", complaintId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateComplaintStatus(
  session: SessionContext,
  complaintId: string,
  newStatus: ComplaintStatus,
  note?: string
) {
  if (session.mode === "demo") {
    const out = mutateDemoDb((db) => {
      const c = db.complaints.find((x) => x.id === complaintId);
      if (!c || !canAccessDemoComplaint(session, c)) {
        throw new Error("Complaint not found or access denied.");
      }

      const role = session.profile.role;
      if (role === "student" && !(c.student_id === session.profile.id && newStatus === "closed" && c.status === "resolved")) {
        throw new Error("Students can only close their own resolved complaints.");
      }
      if (role === "warden" && c.is_safety_emergency) {
        throw new Error("Only Admin can update Ragging & Safety complaints.");
      }

      const now = new Date().toISOString();
      const prev = c.status;
      c.status = newStatus;
      c.updated_at = now;
      if (newStatus === "resolved") c.resolved_at = now;
      if (newStatus === "closed") c.closed_at = now;

      db.history.push({
        id: `h-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        from_status: prev,
        to_status: newStatus,
        changed_by: session.profile.id,
        changed_by_name: session.profile.full_name,
        note: note || `Status updated to ${newStatus.replace("_", " ")}.`,
        created_at: now,
      });

      const student = db.users.find((u) => u.profile.id === c.student_id)?.profile;
      return { c, student };
    });

    if (out.student && out.student.id !== session.profile.id) {
      await emitNotification(session, {
        userId: out.student.id,
        recipientEmail: out.student.email,
        complaintId: out.c.id,
        ticketId: out.c.ticket_id,
        type: "status_changed",
        title: `Status Updated: ${out.c.ticket_id}`,
        message: `Your complaint is now "${newStatus.replace("_", " ")}"${note ? ` — ${note}` : "."}`,
      });
    }
    return out.c;
  }

  const supabase = await createSupabaseServer();
  const patch: Record<string, unknown> = { status: newStatus };
  if (newStatus === "resolved") patch.resolved_at = new Date().toISOString();
  if (newStatus === "closed") patch.closed_at = new Date().toISOString();

  const { data, error } = await supabase
    .from("complaints")
    .update(patch)
    .eq("id", complaintId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function reopenComplaint(
  session: SessionContext,
  complaintId: string,
  reason: string
) {
  if (session.mode === "demo") {
    const out = mutateDemoDb((db) => {
      const c = db.complaints.find((x) => x.id === complaintId);
      if (!c || c.student_id !== session.profile.id) {
        throw new Error("Only the submitting student can reopen this complaint.");
      }
      if (!["resolved", "closed"].includes(c.status)) {
        throw new Error("Only resolved or closed complaints can be reopened.");
      }
      const now = new Date().toISOString();
      const prev = c.status;
      c.status = c.assigned_to ? "assigned" : "submitted";
      c.resolved_at = null;
      c.closed_at = null;
      c.reopen_count += 1;
      c.sla_due_at = new Date(Date.now() + c.sla_hours * 3600000).toISOString();
      c.updated_at = now;

      db.history.push({
        id: `h-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        from_status: prev,
        to_status: c.status,
        changed_by: session.profile.id,
        changed_by_name: c.hide_identity ? "Anonymous Student" : session.profile.full_name,
        note: `Reopened: ${reason}`,
        created_at: now,
      });

      db.comments.push({
        id: `cmt-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        author_id: session.profile.id,
        author_name: c.hide_identity ? "Anonymous Student" : session.profile.full_name,
        author_role: "student",
        body: `Reopened complaint: ${reason}`,
        is_internal: false,
        is_system_event: false,
        created_at: now,
      });

      const adminsAndStaff = db.users
        .filter(
          (u) =>
            u.profile.is_active &&
            (u.profile.role === "admin" ||
              u.profile.id === c.assigned_to ||
              (!c.is_safety_emergency &&
                u.profile.role === "warden" &&
                u.wardenBlockIds.includes(c.block_id)))
        )
        .map((u) => u.profile);

      return { c, targets: adminsAndStaff };
    });

    for (const t of out.targets) {
      await emitNotification(session, {
        userId: t.id,
        recipientEmail: t.email,
        complaintId: out.c.id,
        ticketId: out.c.ticket_id,
        type: "reopened",
        title: `Complaint Reopened: ${out.c.ticket_id}`,
        message: reason,
      });
    }
    return out.c;
  }

  const supabase = await createSupabaseServer();
  const { data: current } = await supabase
    .from("complaints")
    .select("assigned_to, reopen_count, sla_hours")
    .eq("id", complaintId)
    .single();
  if (!current) throw new Error("Complaint not found.");

  const { data, error } = await supabase
    .from("complaints")
    .update({
      status: current.assigned_to ? "assigned" : "submitted",
      resolved_at: null,
      closed_at: null,
      reopen_count: (current.reopen_count ?? 0) + 1,
      sla_due_at: new Date(Date.now() + (current.sla_hours ?? 48) * 3600000).toISOString(),
    })
    .eq("id", complaintId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  await addComplaintComment(session, complaintId, `Reopened complaint: ${reason}`, false);
  return data;
}

export async function rateComplaint(
  session: SessionContext,
  complaintId: string,
  rating: number,
  feedback?: string
) {
  if (session.mode === "demo") {
    return mutateDemoDb((db) => {
      const c = db.complaints.find((x) => x.id === complaintId);
      if (!c || c.student_id !== session.profile.id) {
        throw new Error("Only the submitting student can rate this complaint.");
      }
      if (!["resolved", "closed"].includes(c.status)) {
        throw new Error("You can rate a complaint only after it is resolved.");
      }
      const now = new Date().toISOString();
      const prev = c.status;
      c.rating = rating;
      c.rating_feedback = feedback || null;
      c.status = "closed";
      c.closed_at = now;
      c.updated_at = now;

      db.history.push({
        id: `h-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        from_status: prev,
        to_status: "closed",
        changed_by: session.profile.id,
        changed_by_name: c.hide_identity ? "Anonymous Student" : session.profile.full_name,
        note: `Rated ${rating}/5 stars and closed.`,
        created_at: now,
      });
      return c;
    });
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("complaints")
    .update({
      rating,
      rating_feedback: feedback || null,
      status: "closed",
      closed_at: new Date().toISOString(),
    })
    .eq("id", complaintId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function addComplaintComment(
  session: SessionContext,
  complaintId: string,
  body: string,
  isInternal: boolean
) {
  const safeInternal = session.profile.role === "student" ? false : isInternal;

  if (session.mode === "demo") {
    const out = mutateDemoDb((db) => {
      const c = db.complaints.find((x) => x.id === complaintId);
      if (!c || !canAccessDemoComplaint(session, c)) {
        throw new Error("Complaint not found or access denied.");
      }
      const now = new Date().toISOString();
      const authorName =
        c.hide_identity && session.profile.id === c.student_id
          ? "Anonymous Student"
          : session.profile.full_name;
      const comment: ComplaintComment = {
        id: `cmt-${crypto.randomBytes(4).toString("hex")}`,
        complaint_id: c.id,
        author_id: session.profile.id,
        author_name: authorName,
        author_role: session.profile.role,
        body,
        is_internal: safeInternal,
        is_system_event: false,
        created_at: now,
      };
      db.comments.push(comment);
      c.updated_at = now;

      const recipients = db.users
        .filter((u) => {
          if (u.profile.id === session.profile.id || !u.profile.is_active) return false;
          if (safeInternal && u.profile.role === "student") return false;
          if (u.profile.id === c.student_id) return true;
          if (u.profile.id === c.assigned_to) return true;
          if (u.profile.role === "admin") return true;
          return false;
        })
        .map((u) => u.profile);

      return { c, comment, recipients };
    });

    for (const r of out.recipients) {
      await emitNotification(session, {
        userId: r.id,
        recipientEmail: r.email,
        complaintId: out.c.id,
        ticketId: out.c.ticket_id,
        type: "comment_added",
        title: `New Reply on ${out.c.ticket_id}`,
        message: body.slice(0, 140),
      });
    }
    return out.comment;
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("complaint_comments")
    .insert({
      complaint_id: complaintId,
      author_id: session.profile.id,
      author_role: session.profile.role,
      body,
      is_internal: safeInternal,
      is_system_event: false,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// -----------------------------------------------------------------------------
// Private Attachments
// -----------------------------------------------------------------------------

export async function saveComplaintAttachment(
  session: SessionContext,
  opts: {
    complaintId: string;
    attachmentType: AttachmentType;
    buffer: Buffer;
    originalName: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    ext: "jpg" | "png" | "webp";
  }
): Promise<ComplaintAttachment> {
  const safeName = opts.originalName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const storagePath = `${opts.complaintId}/${opts.attachmentType}/${crypto.randomUUID()}.${opts.ext}`;

  if (session.mode === "demo") {
    const db = readDemoDb();
    const c = db.complaints.find((x) => x.id === opts.complaintId);
    if (!c || !canAccessDemoComplaint(session, c)) {
      throw new Error("Complaint not found or access denied.");
    }
    if (opts.attachmentType === "proof" && !["staff", "admin"].includes(session.profile.role)) {
      throw new Error("Only assigned maintenance staff or Admin can upload proof photos.");
    }
    const existingCount = db.attachments.filter(
      (a) => a.complaint_id === opts.complaintId && a.attachment_type === opts.attachmentType
    ).length;
    if (existingCount >= 4) {
      throw new Error(`Maximum of 4 ${opts.attachmentType} photos allowed per complaint.`);
    }

    const absPath = path.join(DEMO_MEDIA_DIR, storagePath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, opts.buffer);

    const record: ComplaintAttachment = {
      id: `att-${crypto.randomBytes(5).toString("hex")}`,
      complaint_id: opts.complaintId,
      uploaded_by: session.profile.id,
      storage_path: storagePath,
      attachment_type: opts.attachmentType,
      file_name: safeName,
      mime_type: opts.mimeType,
      file_size_bytes: opts.buffer.length,
      created_at: new Date().toISOString(),
    };

    mutateDemoDb((mutable) => {
      mutable.attachments.push(record);
    });

    return {
      ...record,
      signed_url: `/api/complaints/${opts.complaintId}/attachments/${record.id}`,
    };
  }

  const supabase = await createSupabaseServer();
  const { error: upErr } = await supabase.storage
    .from("complaint-media")
    .upload(storagePath, opts.buffer, {
      contentType: opts.mimeType,
      upsert: false,
    });
  if (upErr) throw new Error(upErr.message);

  const { data, error: metaErr } = await supabase
    .from("complaint_attachments")
    .insert({
      complaint_id: opts.complaintId,
      uploaded_by: session.profile.id,
      storage_path: storagePath,
      attachment_type: opts.attachmentType,
      file_name: safeName,
      mime_type: opts.mimeType,
      file_size_bytes: opts.buffer.length,
    })
    .select("*")
    .single();
  if (metaErr || !data) throw new Error(metaErr?.message || "Failed to save attachment metadata.");

  return {
    ...(data as ComplaintAttachment),
    signed_url: `/api/complaints/${opts.complaintId}/attachments/${data.id}`,
  };
}

// -----------------------------------------------------------------------------
// Notifications & Escalation
// -----------------------------------------------------------------------------

export async function listNotifications(session: SessionContext): Promise<NotificationItem[]> {
  if (session.mode === "demo") {
    const db = readDemoDb();
    return db.notifications
      .filter((n) => n.user_id === session.profile.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", session.profile.id)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as NotificationItem[];
}

export async function markNotificationRead(
  session: SessionContext,
  notificationId?: string
) {
  if (session.mode === "demo") {
    mutateDemoDb((db) => {
      for (const n of db.notifications) {
        if (n.user_id === session.profile.id && (!notificationId || n.id === notificationId)) {
          n.is_read = true;
        }
      }
    });
    return;
  }
  const supabase = await createSupabaseServer();
  let q = supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", session.profile.id);
  if (notificationId) q = q.eq("id", notificationId);
  await q;
}

export async function runSlaEscalation(mode: "demo" | "supabase"): Promise<number> {
  if (mode === "demo") {
    const result = mutateDemoDb((db) => {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const escalatedTickets: Complaint[] = [];
      const admins = db.users
        .filter((u) => u.profile.role === "admin" && u.profile.is_active)
        .map((u) => u.profile);

      for (const c of db.complaints) {
        if (
          !["resolved", "closed"].includes(c.status) &&
          !c.is_escalated &&
          new Date(c.sla_due_at).getTime() <= nowMs
        ) {
          c.is_escalated = true;
          c.escalated_at = nowIso;
          c.escalation_reason = `Auto-escalated: unresolved past ${c.sla_hours}-hour SLA deadline.`;
          db.comments.push({
            id: `cmt-${crypto.randomBytes(4).toString("hex")}`,
            complaint_id: c.id,
            author_id: null,
            author_name: "System",
            author_role: "system",
            body: `Ticket automatically escalated to Admin (exceeded ${c.sla_hours}-hour SLA).`,
            is_internal: false,
            is_system_event: true,
            created_at: nowIso,
          });
          for (const adm of admins) {
            db.notifications.unshift({
              id: `ntf-${crypto.randomBytes(4).toString("hex")}`,
              user_id: adm.id,
              complaint_id: c.id,
              ticket_id: c.ticket_id,
              type: "escalated",
              title: `Auto-Escalated: ${c.ticket_id}`,
              message: `"${c.title}" exceeded the ${c.sla_hours}h SLA deadline.`,
              is_read: false,
              email_sent: false,
              email_sent_at: null,
              created_at: nowIso,
            });
          }
          escalatedTickets.push(c);
        }
      }
      return escalatedTickets.length;
    });
    return result;
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("escalate_overdue_complaints");
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}

// -----------------------------------------------------------------------------
// Admin Management
// -----------------------------------------------------------------------------

export async function listAllUsers(session: SessionContext): Promise<Profile[]> {
  if (session.profile.role !== "admin") throw new Error("Forbidden");
  if (session.mode === "demo") {
    return readDemoDb().users.map((u) => u.profile);
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
  return (data ?? []) as Profile[];
}

export async function listApprovedRollNumbers(session: SessionContext): Promise<ApprovedRollNumber[]> {
  if (session.profile.role !== "admin") throw new Error("Forbidden");
  if (session.mode === "demo") {
    return readDemoDb().approved_roll_numbers;
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("approved_roll_numbers")
    .select("*")
    .order("roll_number");
  return (data ?? []) as ApprovedRollNumber[];
}

export async function updateUserRoleAndBlock(
  session: SessionContext,
  userId: string,
  patch: {
    role: UserRole;
    block_id?: string | null;
    staff_specialty?: string | null;
    is_active: boolean;
  }
) {
  if (session.profile.role !== "admin") throw new Error("Forbidden");
  if (session.mode === "demo") {
    return mutateDemoDb((db) => {
      const rec = db.users.find((u) => u.profile.id === userId);
      if (!rec) throw new Error("User not found.");
      rec.profile.role = patch.role;
      rec.profile.block_id = patch.block_id || null;
      rec.profile.staff_specialty = patch.staff_specialty || null;
      rec.profile.is_active = patch.is_active;
      rec.profile.updated_at = new Date().toISOString();
      rec.wardenBlockIds = patch.role === "warden" && patch.block_id ? [patch.block_id] : [];
      return rec.profile;
    });
  }
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      role: patch.role,
      block_id: patch.block_id || null,
      staff_specialty: patch.staff_specialty || null,
      is_active: patch.is_active,
    })
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  await supabase.from("warden_blocks").delete().eq("warden_id", userId);
  if (patch.role === "warden" && patch.block_id) {
    await supabase
      .from("warden_blocks")
      .insert({ warden_id: userId, block_id: patch.block_id });
  }
  return data;
}
