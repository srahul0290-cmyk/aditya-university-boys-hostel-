-- ==============================================================================
-- Migration 0001: Aditya University Hostel Complaint Management Schema
-- PostgreSQL / Supabase
-- ==============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- Enums
-- ------------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'warden', 'staff', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_status as enum ('submitted', 'assigned', 'in_progress', 'resolved', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attachment_type as enum ('issue', 'proof');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'complaint_created',
    'assigned',
    'status_changed',
    'comment_added',
    'escalated',
    'reopened',
    'rated',
    'safety_alert'
  );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------------------------

create table if not exists public.hostel_blocks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  gender text not null check (gender in ('boys', 'girls', 'co-ed')),
  total_floors integer not null default 3 check (total_floors >= 1 and total_floors <= 30),
  warden_contact_name text not null default 'Warden (Placeholder)',
  warden_contact_phone text not null default '+91 90000 00000',
  warden_contact_email text not null default 'warden@adityauniversity.edu.in',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references public.hostel_blocks(id) on delete cascade,
  room_number text not null,
  floor integer not null default 1 check (floor >= 0 and floor <= 30),
  capacity integer not null default 4 check (capacity >= 1 and capacity <= 12),
  is_active boolean not null default true,
  unique (block_id, room_number)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null,
  email text not null unique,
  phone text,
  roll_number text unique,
  block_id uuid references public.hostel_blocks(id) on delete set null,
  room_id uuid references public.rooms(id) on delete set null,
  staff_specialty text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.warden_blocks (
  warden_id uuid not null references public.profiles(id) on delete cascade,
  block_id uuid not null references public.hostel_blocks(id) on delete cascade,
  primary key (warden_id, block_id)
);

create table if not exists public.approved_roll_numbers (
  id uuid primary key default gen_random_uuid(),
  roll_number text not null unique,
  full_name text not null,
  department text not null default 'CSE',
  year_of_study integer not null default 1 check (year_of_study between 1 and 6),
  assigned_block_id uuid references public.hostel_blocks(id) on delete set null,
  assigned_room_id uuid references public.rooms(id) on delete set null,
  is_claimed boolean not null default false,
  claimed_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint roll_number_uppercase check (roll_number = upper(trim(roll_number)))
);

create table if not exists public.complaint_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  default_sla_hours integer not null default 48 check (default_sla_hours between 1 and 720),
  route_to_admin_only boolean not null default false,
  icon text not null default 'wrench',
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_id text not null unique,
  student_id uuid not null references public.profiles(id) on delete restrict,
  category_id uuid not null references public.complaint_categories(id) on delete restrict,
  block_id uuid not null references public.hostel_blocks(id) on delete restrict,
  room_id uuid references public.rooms(id) on delete set null,
  room_label text not null,
  title text not null check (char_length(title) between 5 and 160),
  description text not null check (char_length(description) between 10 and 4000),
  priority public.complaint_priority not null default 'medium',
  status public.complaint_status not null default 'submitted',
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz,
  hide_identity boolean not null default false,
  is_safety_emergency boolean not null default false,
  sla_hours integer not null default 48,
  sla_due_at timestamptz not null default (now() + interval '48 hours'),
  is_escalated boolean not null default false,
  escalated_at timestamptz,
  escalation_reason text,
  resolved_at timestamptz,
  closed_at timestamptz,
  reopen_count integer not null default 0 check (reopen_count >= 0),
  rating integer check (rating between 1 and 5),
  rating_feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaint_attachments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  storage_path text not null unique,
  attachment_type public.attachment_type not null default 'issue',
  file_name text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  created_at timestamptz not null default now()
);

create table if not exists public.complaint_comments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_role text not null check (author_role in ('student', 'warden', 'staff', 'admin', 'system')),
  body text not null check (char_length(body) between 1 and 2000),
  is_internal boolean not null default false,
  is_system_event boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  from_status public.complaint_status,
  to_status public.complaint_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  complaint_id uuid references public.complaints(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  email_sent boolean not null default false,
  email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------------------------
create index if not exists idx_rooms_block on public.rooms(block_id);
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_block on public.profiles(block_id);
create index if not exists idx_approved_rolls_upper on public.approved_roll_numbers(roll_number);
create index if not exists idx_complaints_student on public.complaints(student_id);
create index if not exists idx_complaints_block on public.complaints(block_id);
create index if not exists idx_complaints_assigned on public.complaints(assigned_to);
create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_priority on public.complaints(priority);
create index if not exists idx_complaints_sla_open on public.complaints(sla_due_at)
  where status not in ('resolved', 'closed') and is_escalated = false;
create index if not exists idx_complaints_safety on public.complaints(is_safety_emergency)
  where is_safety_emergency = true;
create index if not exists idx_complaints_created_at on public.complaints(created_at desc);
create index if not exists idx_attachments_complaint on public.complaint_attachments(complaint_id);
create index if not exists idx_comments_complaint on public.complaint_comments(complaint_id, created_at);
create index if not exists idx_history_complaint on public.complaint_status_history(complaint_id, created_at);
create index if not exists idx_notifications_user_unread on public.notifications(user_id, is_read, created_at desc);

-- ------------------------------------------------------------------------------
-- Sequences & Triggers
-- ------------------------------------------------------------------------------
create sequence if not exists public.complaint_ticket_seq start 1001 increment 1;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.handle_updated_at();

create or replace function public.handle_complaint_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cat_admin_only boolean := false;
  cat_sla integer := 48;
  seq_val bigint;
begin
  -- Generate unique ticket ID atomically: AUH-YYYY-XXXX
  if new.ticket_id is null or trim(new.ticket_id) = '' then
    seq_val := nextval('public.complaint_ticket_seq');
    new.ticket_id := 'AUH-' || to_char(now(), 'YYYY') || '-' || lpad(seq_val::text, 4, '0');
  end if;

  -- Check category SLA and safety routing
  select route_to_admin_only, default_sla_hours
    into cat_admin_only, cat_sla
  from public.complaint_categories
  where id = new.category_id;

  if coalesce(cat_admin_only, false) or new.is_safety_emergency then
    new.is_safety_emergency := true;
    new.priority := 'urgent';
    new.sla_hours := 4;
    new.is_escalated := true;
    new.escalated_at := now();
    new.escalation_reason := 'Safety / Anti-Ragging complaint routed directly to Admin.';
  elsif new.priority = 'urgent' then
    new.sla_hours := 4;
  else
    new.sla_hours := coalesce(cat_sla, 48);
  end if;

  new.sla_due_at := coalesce(new.created_at, now()) + make_interval(hours => new.sla_hours);
  return new;
end;
$$;

drop trigger if exists trg_complaint_before_insert on public.complaints;
create trigger trg_complaint_before_insert
  before insert on public.complaints
  for each row execute function public.handle_complaint_before_insert();

create or replace function public.handle_complaint_status_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.complaint_status_history (complaint_id, from_status, to_status, changed_by, note)
    values (
      new.id,
      null,
      new.status,
      new.student_id,
      case
        when new.is_safety_emergency then 'Safety / Ragging complaint routed directly to Admin.'
        else 'Complaint submitted.'
      end
    );
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    insert into public.complaint_status_history (complaint_id, from_status, to_status, changed_by, note)
    values (
      new.id,
      old.status,
      new.status,
      auth.uid(),
      case
        when new.status = 'assigned' and old.status = 'resolved' then 'Complaint reopened by student.'
        when new.status = 'submitted' and old.status in ('resolved', 'closed') then 'Complaint reopened by student.'
        else null
      end
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_complaint_status_history on public.complaints;
create trigger trg_complaint_status_history
  after insert or update on public.complaints
  for each row execute function public.handle_complaint_status_history();

-- ------------------------------------------------------------------------------
-- Automatic SLA Escalation Function (48h standard / 4h urgent)
-- Called by /api/cron/escalate (Vercel Cron / GitHub Actions) or pg_cron.
-- ------------------------------------------------------------------------------
create or replace function public.escalate_overdue_complaints()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  escalated_count integer := 0;
  admin_rec record;
begin
  for rec in
    select id, ticket_id, title, priority, sla_hours
    from public.complaints
    where status not in ('resolved', 'closed')
      and is_escalated = false
      and sla_due_at <= now()
  loop
    update public.complaints
       set is_escalated = true,
           escalated_at = now(),
           escalation_reason = format(
             'Auto-escalated: unresolved past %s-hour SLA deadline.',
             rec.sla_hours
           )
     where id = rec.id;

    insert into public.complaint_comments (
      complaint_id, author_id, author_role, body, is_internal, is_system_event
    ) values (
      rec.id,
      null,
      'system',
      format('Ticket automatically escalated to Admin (exceeded %s-hour SLA).', rec.sla_hours),
      false,
      true
    );

    for admin_rec in
      select id from public.profiles where role = 'admin' and is_active = true
    loop
      insert into public.notifications (user_id, complaint_id, type, title, message)
      values (
        admin_rec.id,
        rec.id,
        'escalated',
        format('Escalated: %s', rec.ticket_id),
        format('"%s" (%s) exceeded the %sh SLA and needs Admin attention.', rec.title, upper(rec.priority::text), rec.sla_hours)
      );
    end loop;

    escalated_count := escalated_count + 1;
  end loop;

  return escalated_count;
end;
$$;
