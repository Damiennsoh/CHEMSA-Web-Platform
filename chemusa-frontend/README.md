# CHEMUSA Web Platform

Member management, communication, events & finance system for the **Chemistry University Students Association (CHEMUSA)** — University of Liberia.

A responsive web application (no install required) that replaces paper records and scattered communication with one secure platform for members, officers, and administrators.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database & Auth | Supabase (PostgreSQL + GoTrue auth) |
| Data access | `@supabase/ssr` (cookie-based sessions) + `@supabase/supabase-js` |
| Icons | lucide-react |
| Hosting | Vercel |
| Package manager | pnpm (npm also works) |
| Keep-alive | GitHub Actions cron → `/api/keep-alive` |

## Features

### Member area (`/dashboard`)
- Profile with photo upload (Supabase Storage `avatars` bucket), editable name/phone/academic level/year admitted
- Categorized announcements feed with notification bell (unread count badge)
- Events listing with self-registration
- Read-only finance summary (Income | Expenditure | Current Balance)
- Document library with audience-scoped access
- Sign out

### Admin / Executive area (`/admin`, officers & admins only)
- **Members**: approve pending registrations (admin only), deactivate, edit official fields, assign roles, **CSV import** (creates accounts + member records), **CSV export backup**
- **Announcements**: categorized publishing (General, Meetings, Elections, Events & Activities, Scholarships & Funding, Internships & Employment, Competitions, Workshops & Seminars, Academic Opportunities) with public/member visibility
- **Events**: create events, track registrations, per-member attendance check-off
- **Finance ledger**: income/expenditure entry in integer cents, admin-managed categories, monthly summaries, balance cards
- **Executives**: assign constitutional offices with term dates, end terms, past-administration archive
- **Documents**: upload to private `chemusa-documents` bucket with public/members/executives visibility

### Public area
- Landing page, About, current Executive team listing, public announcements/events

## User roles

| Role | Access |
| --- | --- |
| Public (no login) | Public info, `is_public` announcements/documents/events |
| Member (`status=active`) | Own profile, member announcements, event registration, read-only finance summary |
| Officer (`role=officer`) | Member records, publish announcements, manage events/attendance/documents, finance entry |
| Admin (`role=admin`) | Everything + member approvals, role changes, category management, CSV import |

Enforced at three levels: middleware redirect, admin layout check, and Postgres RLS/triggers.

## Database schema

Tables (see `supabase/schema.sql`):

- `members` — profiles linked to `auth.users`; fields: name, student ID, academic level, admission/graduation year, status (`pending`/`active`/`inactive`), role, committee role, contact info, avatar, `last_announcement_read_at`
- `transactions` — finance ledger; `amount` stored as **integer cents**
- `finance_categories` — admin-editable income/expenditure categories
- `announcements` — categorized posts with `is_public` flag
- `executives` — constitutional offices + term dates (administration archive)
- `events`, `event_registrations`, `attendance`
- `documents` — metadata for files in the private `chemusa-documents` storage bucket

Key database objects:

- `handle_new_user()` trigger — auto-creates a `pending` member row on signup
- `is_officer()` / `is_admin()` helpers for RLS
- `protect_member_fields()` trigger — members can edit contact/academic fields only; approvals (`pending→active`) and role changes are **admin-only**; other official fields are officer-editable
- Row Level Security enabled on every table

## Local setup

1. Install dependencies:

   ```bash
   pnpm install   # or: npm install
   ```

2. Create `.env.local` (see `.env.local.example`):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key>   # server-only, NEVER expose
   ```

3. Provision the database: run `supabase/schema.sql` in the Supabase SQL Editor (Dashboard → SQL Editor). It creates all tables, enums, functions, triggers, RLS policies, and storage buckets (`chemusa-documents` private, `avatars` public).
   For an existing deployment, run `supabase/finance-summary-officers-only.sql` in the SQL Editor to restrict association-wide finance totals to active officers and admins.

4. Start the dev server:

   ```bash
   pnpm dev   # http://localhost:3000
   ```

5. Promote your first account (run once in SQL Editor after registering):

   ```sql
   update public.members set role = 'admin', status = 'active'
   where email = 'you@example.com';
   ```

## Environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Publishable key (`sb_publishable_...`) for client/auth access |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | `sb_secret_...` — bypasses RLS; used by `/api/keep-alive`, `/api/admin/import-members`, `/api/admin/export-members`. Never prefix with `NEXT_PUBLIC_`. |

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve production build |
| `pnpm lint` | Next.js linter |

## API routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/keep-alive` | GET | Pings DB via service role so Supabase doesn't pause (hit every ~3 days by GitHub Actions) |
| `/api/admin/import-members` | POST | Admin-only CSV import → creates auth users + member rows |
| `/api/admin/export-members` | GET | Officer+ CSV backup of all members |

## Deployment

Deployed on Vercel. Required env vars in Vercel → Settings → Environment Variables: all three variables above.

Keep-alive: GitHub Actions workflow `.github/workflows/supabase-keep-alive.yml` pings `https://<app>/api/keep-alive` every 3 days. Requires repo secret `APP_URL` = live app URL.

## CSV member import format

```csv
full_name,email,student_id,academic_level,year_of_admission,phone,committee_role,status,role
Jane Doe,jane@example.com,CHEM2022-001,Junior,2022,+23177000000,Treasurer,active,member
```

- `email` is required; missing passwords get a generated temp password (shown once in the import results)
- `status`: `active` | `inactive` | `pending` (default `active`)
- `role`: `member` | `officer` | `admin` (default `member`)
- `academic_level`: `Freshman` | `Sophomore` | `Junior` | `Senior`

## Project structure

```
src/
  app/
    (auth)/          login & register pages
    (public)/        landing, about, executives
    (member)/        member dashboard (announcements, events, finance, documents, profile)
    (executive)/     admin panel (members, announcements, events, finance, executives, documents, settings)
    api/             keep-alive + admin import/export routes
  components/        forms, layouts, ui, documents library, profile, events
  lib/supabase/      client, server, middleware helpers, service (server-only)
  types/             database entity types
supabase/schema.sql  full database schema + RLS
```

## Notes

- Money is stored as integer cents to avoid floating-point errors; forms convert dollars → cents on submit.
- Elections module is intentionally excluded (Phase 3); election *announcements* are supported.
- Proposal reference: `../CHEMUSA_Web_Platform_Proposal_v2.docx`
