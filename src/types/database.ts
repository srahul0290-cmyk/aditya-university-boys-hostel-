export type UserRole = "student" | "warden" | "staff" | "admin";

export type ComplaintPriority = "low" | "medium" | "high" | "urgent";

export type ComplaintStatus =
  | "submitted"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed";

export type AttachmentType = "issue" | "proof";

export type NotificationType =
  | "complaint_created"
  | "assigned"
  | "status_changed"
  | "comment_added"
  | "escalated"
  | "reopened"
  | "rated"
  | "safety_alert";

export interface HostelBlock {
  id: string;
  code: string;
  name: string;
  gender: "boys" | "girls" | "co-ed";
  total_floors: number;
  warden_contact_name: string;
  warden_contact_phone: string;
  warden_contact_email: string;
  is_active: boolean;
  created_at: string;
}

export interface Room {
  id: string;
  block_id: string;
  room_number: string;
  floor: number;
  capacity: number;
  is_active: boolean;
}

export interface ApprovedRollNumber {
  id: string;
  roll_number: string;
  full_name: string;
  department: string;
  year_of_study: number;
  assigned_block_id: string | null;
  assigned_room_id: string | null;
  is_claimed: boolean;
  claimed_by: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string | null;
  roll_number: string | null;
  block_id: string | null;
  room_id: string | null;
  staff_specialty: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ComplaintCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  default_sla_hours: number;
  route_to_admin_only: boolean;
  icon: string;
  is_active: boolean;
  sort_order: number;
}

export interface Complaint {
  id: string;
  ticket_id: string;
  student_id: string;
  category_id: string;
  block_id: string;
  room_id: string | null;
  room_label: string;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assigned_to: string | null;
  assigned_by: string | null;
  assigned_at: string | null;
  hide_identity: boolean;
  is_safety_emergency: boolean;
  sla_hours: number;
  sla_due_at: string;
  is_escalated: boolean;
  escalated_at: string | null;
  escalation_reason: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopen_count: number;
  rating: number | null;
  rating_feedback: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Safe complaint shape returned to UI after server-side RBAC + identity masking.
 * When `hide_identity` is true and viewer is warden/staff, student fields are masked.
 */
export interface ComplaintView extends Omit<Complaint, "student_id"> {
  student_id: string | null;
  student_name: string;
  student_roll_number: string | null;
  student_phone: string | null;
  student_email: string | null;
  identity_masked: boolean;
  category_name: string;
  category_slug: string;
  block_code: string;
  block_name: string;
  assigned_staff_name: string | null;
  assigned_staff_specialty: string | null;
  attachment_count: number;
  comment_count: number;
}

export interface ComplaintAttachment {
  id: string;
  complaint_id: string;
  uploaded_by: string;
  storage_path: string;
  attachment_type: AttachmentType;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
  signed_url?: string;
}

export interface ComplaintComment {
  id: string;
  complaint_id: string;
  author_id: string | null;
  author_name: string;
  author_role: UserRole | "system";
  body: string;
  is_internal: boolean;
  is_system_event: boolean;
  created_at: string;
}

export interface ComplaintStatusHistory {
  id: string;
  complaint_id: string;
  from_status: ComplaintStatus | null;
  to_status: ComplaintStatus;
  changed_by: string | null;
  changed_by_name: string;
  note: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  complaint_id: string | null;
  ticket_id?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  email_sent: boolean;
  email_sent_at: string | null;
  created_at: string;
}

export interface ComplaintDetailPayload {
  complaint: ComplaintView;
  attachments: ComplaintAttachment[];
  comments: ComplaintComment[];
  history: ComplaintStatusHistory[];
  canAssign: boolean;
  canUpdateStatus: boolean;
  canUploadProof: boolean;
  canAddInternalNote: boolean;
  canReopen: boolean;
  canRate: boolean;
  canClose: boolean;
}
