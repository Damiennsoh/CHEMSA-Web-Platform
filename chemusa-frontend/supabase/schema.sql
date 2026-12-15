-- CHEMSA database schema (Phase 1 + Phase 2)
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor).
-- WARNING: the DROP statements below wipe existing app tables.
-- Safe while CHEMUSA has no production data.

drop table if exists public.attendance cascade;
drop table if exists public.event_registrations cascade;
drop table if exists public.events cascade;
drop table if exists public.documents cascade;
drop table if exists public.executives cascade;
drop table if exists public.announcements cascade;
drop table if exists public.transactions cascade;
drop table if exists public.members cascade;

drop type if exists document_visibility cascade;
drop type if exists transaction_type cascade;
drop type if exists member_role cascade;
drop type if exists academic_level cascade;
drop type if exists membership_status cascade;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop function if exists public.is_officer();

create type membership_status as enum ('active', 'inactive', 'pending');
create type academic_level as enum ('Freshman', 'Sophomore', 'Junior', 'Senior');
create type member_role as enum ('member', 'officer', 'admin');
create type transaction_type as enum ('income', 'expenditure');
create type document_visibility as enum ('public', 'members', 'executives');

create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  student_id text unique,
  academic_level academic_level,
  year_of_admission integer,
  graduation_year integer,
  status membership_status not null default 'pending',
  role member_role not null default 'member',
  committee_role text,
  email text not null,
  phone text,
  avatar_url text,
  last_announcement_read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Dues periods: admins define per-semester or per-year dues with an
-- amount and due date; members see paid/missed status against these.
create table public.dues_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  period_type text not null check (period_type in ('semester', 'year')),
  amount bigint not null,
  due_date date,
  active boolean not null default true,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Money is stored as integer cents to avoid floating-point errors
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  type transaction_type not null,
  category text not null,
  amount bigint not null check (amount >= 0),
  description text,
  transaction_date date not null default current_date,
  recorded_by uuid references auth.users (id),
  payer_id uuid references public.members (id) on delete set null,
  dues_period_id uuid references public.dues_periods (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Association-wide totals are restricted to active officers and admins;
-- individual ledger rows are restricted by RLS to officers and the payer.
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null,
  is_public boolean not null default false,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Constitutional offices; terms give us the administration archive
create table public.executives (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  office text not null,               -- e.g. "President", per CHEMUSA constitution
  term_start date not null default current_date,
  term_end date,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  event_time time,
  location text,
  is_public boolean not null default true,
  requires_registration boolean not null default false,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, member_id)
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  attended boolean not null default false,
  recorded_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (event_id, member_id)
);

-- file_path is the object path inside the private `chemusa-documents`
-- Storage bucket; access is via short-lived signed URLs.
-- Finance categories are admin-editable to match CHEMUSA's books
create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  type transaction_type not null,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (type, name)
);

insert into public.finance_categories (type, name) values
  ('income', 'Membership Dues'), ('income', 'Fundraising'), ('income', 'Donations'),
  ('income', 'Event Fees'), ('income', 'Project Income'), ('income', 'Other Income'),
  ('expenditure', 'Events'), ('expenditure', 'Transportation'), ('expenditure', 'Printing'),
  ('expenditure', 'Equipment/Materials'), ('expenditure', 'Projects'),
  ('expenditure', 'Administrative'), ('expenditure', 'Other');

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_path text not null,
  visibility document_visibility not null default 'members',
  uploaded_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Private storage bucket for documents (signed URLs, 60s expiry in app)
insert into storage.buckets (id, name, public)
values ('chemusa-documents', 'chemusa-documents', false)
on conflict (id) do nothing;

-- Auto-create a member row (pending approval) on sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.members (id, full_name, student_id, academic_level, year_of_admission, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'student_id', ''),
    nullif(new.raw_user_meta_data ->> 'academic_level', '')::academic_level,
    nullif(new.raw_user_meta_data ->> 'year_of_admission', '')::integer,
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Members may edit their own contact/academic fields, but official
-- fields (status, role, committee role, student ID) are officer-only.
create or replace function public.protect_member_fields()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- auth.uid() is null for service-role/SQL-editor contexts: allow those
  if auth.uid() is null then
    return new;
  end if;

  -- Approvals (pending -> active) and role changes are admin-only
  if (old.status = 'pending' and new.status = 'active')
     or new.role is distinct from old.role then
    if not public.is_admin() then
      raise exception 'Only admins can approve members or change roles';
    end if;
    return new;
  end if;

  if not public.is_officer() then
    if new.status is distinct from old.status
       or new.committee_role is distinct from old.committee_role
       or new.student_id is distinct from old.student_id then
      raise exception 'Only officers can modify official member fields';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_member_fields
  before update on public.members
  for each row execute function public.protect_member_fields();

-- Helper: is the current user an active officer/admin?
create or replace function public.is_officer()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.members m
    where m.id = auth.uid()
      and m.status = 'active'
      and m.role in ('officer', 'admin')
  );
$$;

create or replace view public.financial_summary as
select
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::bigint as total_income,
  coalesce(sum(case when type = 'expenditure' then amount else 0 end), 0)::bigint as total_expenditure,
  coalesce(sum(case when type = 'income' then amount else -amount end), 0)::bigint as current_balance
from public.transactions
where public.is_officer();

grant select on public.financial_summary to authenticated;

alter table public.finance_categories enable row level security;

-- Helper: is the current user an active admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.members m
    where m.id = auth.uid()
      and m.status = 'active'
      and m.role = 'admin'
  );
$$;

create policy "members read finance categories"
  on public.finance_categories for select
  to authenticated
  using (true);

create policy "admins manage finance categories"
  on public.finance_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Dues periods: all members read, only admins manage
alter table public.dues_periods enable row level security;

create policy "members read dues periods"
  on public.dues_periods for select
  to authenticated
  using (true);

create policy "admins manage dues periods"
  on public.dues_periods for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Row Level Security
alter table public.members enable row level security;
alter table public.transactions enable row level security;
alter table public.announcements enable row level security;
alter table public.executives enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.attendance enable row level security;
alter table public.documents enable row level security;

-- Members
create policy "members read directory"
  on public.members for select
  to authenticated
  using (true);

create policy "members update own contact fields"
  on public.members for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "officers manage members"
  on public.members for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

-- Transactions: officers see all, members see only rows they paid
create policy "read transactions"
  on public.transactions for select
  to authenticated
  using (public.is_officer() or payer_id = auth.uid());

create policy "officers manage transactions"
  on public.transactions for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

-- Announcements: officers publish, members read member-only, public reads is_public
create policy "read announcements"
  on public.announcements for select
  using (
    is_public
    or (auth.role() = 'authenticated' and exists (
      select 1 from public.members m
      where m.id = auth.uid() and m.status = 'active'
    ))
  );

create policy "officers publish announcements"
  on public.announcements for insert
  to authenticated
  with check (public.is_officer());

-- Executives: public reads current officers; officers manage terms
create policy "public reads current executives"
  on public.executives for select
  using (is_current = true);

create policy "officers manage executives"
  on public.executives for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

-- Events: everyone reads, members self-register, officers manage
create policy "read events"
  on public.events for select
  using (is_public or auth.role() = 'authenticated');

create policy "officers manage events"
  on public.events for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

create policy "members read registrations"
  on public.event_registrations for select
  to authenticated
  using (true);

create policy "members self register"
  on public.event_registrations for insert
  to authenticated
  with check (member_id = auth.uid());

create policy "members self unregister"
  on public.event_registrations for delete
  to authenticated
  using (member_id = auth.uid());

create policy "officers manage registrations"
  on public.event_registrations for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

create policy "read attendance"
  on public.attendance for select
  to authenticated
  using (true);

create policy "officers manage attendance"
  on public.attendance for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

-- Documents: visibility-scoped reads, officers upload/manage
create policy "read documents"
  on public.documents for select
  using (
    visibility = 'public'
    or (auth.role() = 'authenticated' and exists (
      select 1 from public.members m
      where m.id = auth.uid() and m.status = 'active'
    ) and visibility in ('public', 'members'))
    or (public.is_officer() and visibility = 'executives')
  );

create policy "officers manage documents"
  on public.documents for all
  to authenticated
  using (public.is_officer())
  with check (public.is_officer());

-- Storage policies (must come after is_officer() is defined)
create policy "officers upload documents"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'chemusa-documents' and public.is_officer());

create policy "authenticated read documents"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'chemusa-documents');

create policy "officers delete documents"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'chemusa-documents' and public.is_officer());

-- Avatar bucket: public read, members upload their own folder
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "authenticated upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "authenticated update own avatar"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "public read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');
