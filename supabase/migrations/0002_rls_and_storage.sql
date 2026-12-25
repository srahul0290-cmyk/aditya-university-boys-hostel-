-- ==============================================================================
-- Migration 0002: Row Level Security (RLS), Identity Masking & Private Storage
-- ==============================================================================

-- Helper functions (SECURITY DEFINER to avoid recursive RLS lookups)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_warden_for_block(target_block uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'warden'
      and p.is_active = true
      and (
        p.block_id = target_block
        or exists (
          select 1 from public.warden_blocks wb
          where wb.warden_id = p.id and wb.block_id = target_block
        )
      )
  );
$$;

create or replace function public.can_access_complaint(target_complaint uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.complaints c
    where c.id = target_complaint
      and (
        public.is_admin()
        or c.student_id = auth.uid()
        or (c.assigned_to = auth.uid() and public.current_user_role() = 'staff')
        or (
          public.is_warden_for_block(c.block_id)
          and c.is_safety_emergency = false
        )
      )
  );
$$;

-- Enable RLS on ALL tables
alter table public.hostel_blocks enable row level security;
alter table public.rooms enable row level security;
alter table public.profiles enable row level security;
alter table public.warden_blocks enable row level security;
alter table public.approved_roll_numbers enable row level security;
alter table public.complaint_categories enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_attachments enable row level security;
alter table public.complaint_comments enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.notifications enable row level security;

-- ------------------------------------------------------------------------------
-- hostel_blocks, rooms, complaint_categories
-- ------------------------------------------------------------------------------
create policy "Public read active hostel blocks"
  on public.hostel_blocks for select
  using (is_active = true or public.is_admin());

create policy "Admin manage hostel blocks"
  on public.hostel_blocks for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Authenticated read active rooms"
  on public.rooms for select
  using (auth.role() = 'authenticated' and (is_active = true or public.is_admin()));

create policy "Admin manage rooms"
  on public.rooms for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Authenticated read active categories"
  on public.complaint_categories for select
  using (is_active = true or public.is_admin());

create policy "Admin manage categories"
  on public.complaint_categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------------------------
create policy "Users read own profile or admin reads all"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "Wardens read staff directory for assignment"
  on public.profiles for select
  using (
    public.current_user_role() = 'warden'
    and role = 'staff'
    and is_active = true
  );

create policy "Users update own non-privileged profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
    and is_active = (select is_active from public.profiles where id = auth.uid())
  );

create policy "Admin manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- warden_blocks & approved_roll_numbers
-- ------------------------------------------------------------------------------
create policy "Warden reads own blocks or admin reads all"
  on public.warden_blocks for select
  using (warden_id = auth.uid() or public.is_admin());

create policy "Admin manage warden blocks"
  on public.warden_blocks for all
  using (public.is_admin())
  with check (public.is_admin());

-- Roll numbers allowlist: ONLY Admin directly queries/manages.
-- Sign-up verification goes through server-side API route using service role.
create policy "Admin manage approved roll numbers"
  on public.approved_roll_numbers for all
  using (public.is_admin())
  with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- complaints
-- ------------------------------------------------------------------------------
create policy "Select complaints by role"
  on public.complaints for select
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (assigned_to = auth.uid() and public.current_user_role() = 'staff')
    or (public.is_warden_for_block(block_id) and is_safety_emergency = false)
  );

create policy "Students insert own complaints"
  on public.complaints for insert
  with check (
    student_id = auth.uid()
    and public.current_user_role() = 'student'
    and status = 'submitted'
  );

create policy "Admin update any complaint"
  on public.complaints for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Warden update non-safety complaints in assigned block"
  on public.complaints for update
  using (public.is_warden_for_block(block_id) and is_safety_emergency = false)
  with check (public.is_warden_for_block(block_id) and is_safety_emergency = false);

create policy "Staff update assigned complaints"
  on public.complaints for update
  using (assigned_to = auth.uid() and public.current_user_role() = 'staff')
  with check (assigned_to = auth.uid() and public.current_user_role() = 'staff');

create policy "Student reopen or rate own resolved complaint"
  on public.complaints for update
  using (student_id = auth.uid() and status in ('resolved', 'closed'))
  with check (student_id = auth.uid());

-- ------------------------------------------------------------------------------
-- complaint_attachments
-- ------------------------------------------------------------------------------
create policy "Read attachments for accessible complaints"
  on public.complaint_attachments for select
  using (public.can_access_complaint(complaint_id));

create policy "Upload attachments for accessible complaints"
  on public.complaint_attachments for insert
  with check (
    uploaded_by = auth.uid()
    and public.can_access_complaint(complaint_id)
  );

create policy "Admin delete attachments"
  on public.complaint_attachments for delete
  using (public.is_admin());

-- ------------------------------------------------------------------------------
-- complaint_comments
-- ------------------------------------------------------------------------------
create policy "Read comments respecting internal flag"
  on public.complaint_comments for select
  using (
    public.can_access_complaint(complaint_id)
    and (is_internal = false or public.current_user_role() in ('warden', 'staff', 'admin'))
  );

create policy "Post comments on accessible complaints"
  on public.complaint_comments for insert
  with check (
    author_id = auth.uid()
    and public.can_access_complaint(complaint_id)
    and (is_internal = false or public.current_user_role() in ('warden', 'staff', 'admin'))
  );

-- ------------------------------------------------------------------------------
-- complaint_status_history
-- ------------------------------------------------------------------------------
create policy "Read history for accessible complaints"
  on public.complaint_status_history for select
  using (public.can_access_complaint(complaint_id));

-- ------------------------------------------------------------------------------
-- notifications
-- ------------------------------------------------------------------------------
create policy "Users read own notifications"
  on public.notifications for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Users mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- Server-side identity-masking RPC (enforces hide_identity for staff/warden)
-- ------------------------------------------------------------------------------
create or replace function public.get_masked_complaints()
returns table (
  id uuid,
  ticket_id text,
  student_id uuid,
  student_name text,
  student_roll_number text,
  student_phone text,
  student_email text,
  identity_masked boolean,
  category_id uuid,
  category_name text,
  category_slug text,
  block_id uuid,
  block_code text,
  block_name text,
  room_id uuid,
  room_label text,
  title text,
  description text,
  priority public.complaint_priority,
  status public.complaint_status,
  assigned_to uuid,
  assigned_by uuid,
  assigned_at timestamptz,
  assigned_staff_name text,
  assigned_staff_specialty text,
  hide_identity boolean,
  is_safety_emergency boolean,
  sla_hours integer,
  sla_due_at timestamptz,
  is_escalated boolean,
  escalated_at timestamptz,
  escalation_reason text,
  resolved_at timestamptz,
  closed_at timestamptz,
  reopen_count integer,
  rating integer,
  rating_feedback text,
  attachment_count bigint,
  comment_count bigint,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.ticket_id,
    case when c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()
      then null else c.student_id end,
    case when c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()
      then 'Anonymous Student' else sp.full_name end,
    case when c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()
      then null else sp.roll_number end,
    case when c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()
      then null else sp.phone end,
    case when c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()
      then null else sp.email end,
    (c.hide_identity and not public.is_admin() and c.student_id <> auth.uid()),
    c.category_id,
    cat.name,
    cat.slug,
    c.block_id,
    hb.code,
    hb.name,
    c.room_id,
    c.room_label,
    c.title,
    c.description,
    c.priority,
    c.status,
    c.assigned_to,
    c.assigned_by,
    c.assigned_at,
    st.full_name,
    st.staff_specialty,
    c.hide_identity,
    c.is_safety_emergency,
    c.sla_hours,
    c.sla_due_at,
    c.is_escalated,
    c.escalated_at,
    c.escalation_reason,
    c.resolved_at,
    c.closed_at,
    c.reopen_count,
    c.rating,
    c.rating_feedback,
    (select count(*) from public.complaint_attachments a where a.complaint_id = c.id),
    (
      select count(*) from public.complaint_comments cm
      where cm.complaint_id = c.id
        and (cm.is_internal = false or public.current_user_role() in ('warden', 'staff', 'admin'))
    ),
    c.created_at,
    c.updated_at
  from public.complaints c
  join public.profiles sp on sp.id = c.student_id
  join public.complaint_categories cat on cat.id = c.category_id
  join public.hostel_blocks hb on hb.id = c.block_id
  left join public.profiles st on st.id = c.assigned_to
  where public.can_access_complaint(c.id)
  order by c.created_at desc;
$$;

-- Prevent students from modifying privileged complaint fields directly via API
create or replace function public.guard_student_complaint_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() = 'student' then
    if new.student_id is distinct from old.student_id
      or new.ticket_id is distinct from old.ticket_id
      or new.category_id is distinct from old.category_id
      or new.block_id is distinct from old.block_id
      or new.priority is distinct from old.priority
      or new.assigned_to is distinct from old.assigned_to
      or new.assigned_by is distinct from old.assigned_by
      or new.is_safety_emergency is distinct from old.is_safety_emergency
      or new.is_escalated is distinct from old.is_escalated
      or new.sla_hours is distinct from old.sla_hours
    then
      raise exception 'Students cannot modify privileged complaint fields.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_student_complaint_update on public.complaints;
create trigger trg_guard_student_complaint_update
  before update on public.complaints
  for each row execute function public.guard_student_complaint_update();

-- ------------------------------------------------------------------------------
-- Private Storage Bucket: complaint-media
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'complaint-media',
  'complaint-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS: object path convention is "{complaint_id}/{issue|proof}/{filename}"
create policy "Authorized users read complaint media"
  on storage.objects for select
  using (
    bucket_id = 'complaint-media'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_access_complaint(((storage.foldername(name))[1])::uuid)
  );

create policy "Authorized users upload complaint media"
  on storage.objects for insert
  with check (
    bucket_id = 'complaint-media'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_access_complaint(((storage.foldername(name))[1])::uuid)
  );
