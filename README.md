# Aditya University Hostel Care — Complaint Management System

A full-stack, mobile-first Hostel Complaint & Maintenance Management Portal for **Aditya University** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Supabase (PostgreSQL, Auth, Storage)**, **Zod**, **Recharts**, and **Resend**.

---

## Features

- **4 Role-Based Portals**: Student, Warden (block-scoped), Maintenance Staff (assigned tasks only), and Admin.
- **Pre-Approved Roll Number Sign-Up**: Only students whose roll numbers are pre-approved by Admin can register.
- **Complaint Lifecycle & Ticket IDs**: Atomic `AUH-YYYY-XXXX` ticket IDs with visual timeline (`Submitted → Assigned → In Progress → Resolved → Closed`).
- **Two-Way Comments & Internal Notes**: Students and staff communicate directly on each ticket; staff/wardens/admins can add internal notes hidden from students.
- **Reopen & Rate**: Students can reopen resolved/closed complaints with a reason, or rate the solution (1–5 stars + feedback) to close.
- **Private Photo Uploads**: JPEG, PNG, and WebP images (5 MB max, up to 4 issue photos + 4 proof photos) verified with server-side magic-byte checks and served via authorized routes / signed Supabase URLs.
- **Automatic SLA Escalation**: Unresolved complaints escalate to Admin automatically after **48 hours** (or **4 hours** for urgent & safety issues).
- **Student Privacy Toggle**: Students can hide their name from staff/wardens on sensitive complaints (clearly informing them that Admin retains visibility). Enforced server-side & in the database RPC (`get_masked_complaints()`).
- **Emergency & Anti-Ragging Support**: Dedicated `/emergency` page and global banner featuring the **National Anti-Ragging Helpline (`1800-180-5522`)** and placeholder warden contacts. Ragging & safety complaints bypass wardens and route **straight to Admin**.
- **Admin Dashboard**: Recharts analytics (by category, status, hostel block), search, multi-filters, Escalations & Safety queues, manual SLA check trigger, and formula-injection-safe CSV export.
- **In-App & Email Notifications**: Real-time polling bell dropdown + `/notifications` inbox + Resend HTML email notifications (safe console preview fallback in development).
- **Light & Dark Mode**: Navy Blue, White, and Orange accent institutional theme.

---

## Project Structure

```text
src/
  app/
    page.tsx                       # Landing page
    emergency/page.tsx             # Anti-Ragging Helpline & Warden contacts
    login/page.tsx                 # Login
    signup/page.tsx                # Roll-number-verified student sign-up
    student/page.tsx               # Student dashboard
    warden/page.tsx                # Warden block dashboard
    staff/page.tsx                 # Maintenance staff dashboard
    admin/
      page.tsx                     # Admin analytics, queues & CSV export
      users/page.tsx               # Manage users, roles, blocks & specialties
      roll-numbers/page.tsx        # Pre-approved roll number allowlist
      blocks/page.tsx              # Hostel blocks, warden contacts & rooms
      categories/page.tsx          # Categories, SLA & safety routing
    complaints/
      new/page.tsx                 # New complaint form
      [id]/page.tsx                # Complaint details, timeline, photos, comments
    notifications/page.tsx         # Notification inbox
    profile/page.tsx               # Profile & settings
    api/
      auth/{login,signup,logout,verify-roll}/
      complaints/ & [id]/{,comments,attachments/[attId]}
      notifications/
      profile/
      cron/escalate/               # Secret-protected 48h/4h auto-escalation
      admin/{export,manage}/
supabase/
  migrations/
    0001_initial_schema.sql        # Schema, enums, triggers, ticket IDs, SLA fn
    0002_rls_and_storage.sql       # RLS, identity-masking RPC, private storage
    0003_optional_pg_cron.sql      # Optional pg_cron snippet
  seed.sql                         # Blocks, rooms, categories, demo roll numbers
```

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
```
*(On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd install`.)*

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

#### Option A — Instant Dev Demo Mode (no Supabase required yet)
In `.env.local`:
```env
DEV_DEMO_MODE=true
CRON_SECRET=dev-cron-secret-aditya-hostel-2026-local
```
> **Security note:** `DEV_DEMO_MODE` is strictly disabled when `NODE_ENV === "production"`. It stores demo data locally inside `.demo-data/` (gitignored).

**Development-Only Test Accounts** (password for all: `Aditya@123`):
| Role | Email | Notes |
| :--- | :--- | :--- |
| Admin | `admin@aditya.demo` | Sees all tickets, hidden identities & Ragging/Safety alerts |
| Warden (BH-A) | `warden.bha@aditya.demo` | Scoped to Boys Hostel A; cannot see safety/ragging alerts |
| Staff (Electrical) | `staff.elec@aditya.demo` | Sees only assigned electrical/maintenance tickets |
| Student 1 | `student1@aditya.demo` | Roll `24A91A0501` (BH-A Room 204) |
| Student 2 | `student2@aditya.demo` | Roll `24A91A0503` (GH-A Room 302) |

Unclaimed pre-approved roll numbers for testing `/signup`: `24A91A0502`, `24A91A0504`, `24A91A0505`.

#### Option B — Live Supabase Project
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_storage.sql`
   - `supabase/seed.sql` *(optional starter data — replace placeholder warden contacts before launch)*
3. Copy Project URL, Anon Key, and Service Role Key into `.env.local` and set `DEV_DEMO_MODE=false`.
4. Create your first Admin user in Supabase **Authentication → Users**, then insert their profile row with `role = 'admin'` in the `profiles` table via SQL Editor:
   ```sql
   insert into public.profiles (id, role, full_name, email, is_active)
   values ('<auth-user-uuid>', 'admin', 'Chief Warden Admin', 'admin@your-domain.com', true);
   ```

### 3. Run the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Free Deployment (Supabase + Vercel)

1. **Supabase (Free Tier)**
   - Run the migrations (`0001`, `0002`) and optionally `seed.sql`.
   - Verify Storage bucket `complaint-media` exists and is set to **Private**.
   - Under **Authentication → URL Configuration**, add your Vercel URL (`https://your-app.vercel.app`) to Site URL and Redirect URLs (`https://your-app.vercel.app/auth/callback`).

2. **Email Notifications via Resend (Free Tier — optional)**
   - Sign up at [resend.com](https://resend.com), generate an API key, verify your domain (or use `onboarding@resend.dev` for testing), and set `RESEND_API_KEY` and `EMAIL_FROM`.

3. **Vercel (Free Hobby Tier)**
   - Push this repository to GitHub.
   - Import the repo into [vercel.com](https://vercel.com).
   - Add Environment Variables:
     - `NEXT_PUBLIC_APP_URL` = `https://your-app.vercel.app`
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY` *(keep server-only)*
     - `CRON_SECRET` *(generate with `openssl rand -hex 32`)*
     - `RESEND_API_KEY` & `EMAIL_FROM` *(optional)*
     - `DEV_DEMO_MODE` = `false`
   - Deploy! `vercel.json` configures the hourly `/api/cron/escalate` check automatically. For more frequent checks (every 15 minutes) on Supabase Pro or via external free cron (e.g., GitHub Actions), send `POST /api/cron/escalate` with header `Authorization: Bearer <CRON_SECRET>`.

4. **Pre-Launch Checklist**
   - Replace placeholder warden phone numbers & emails in **Admin → Blocks & Rooms** and `src/lib/constants.ts`.
   - Upload real student roll numbers in **Admin → Roll Numbers**.
   - Add Upstash Redis env vars (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) for distributed rate limiting across Vercel serverless instances.
