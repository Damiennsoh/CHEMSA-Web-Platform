-- CHEMSA database schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- or via `supabase db push` once the project is linked.

create type membership_status as enum ('active', 'inactive', 'pending');
create type academic_level as enum ('Freshman', 'Sophomore', 'Junior', 'Senior');
create type member_role as enum ('member', 'officer', 'admin');
create type transaction_type as enum ('income', 'expenditure');

create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  student_id text unique,
  academic_level academic_level,
  year_of_admission integer,
  status membership_status not null default 'pending',
  role member_role not null default 'member',
  email text not null,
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
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null,
  is_public boolean not null default false,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Auto-create a member row (pending approval) on sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.members (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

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

-- Row Level Security
alter table public.members enable row level security;
alter table public.transactions enable row level security;
alter table public.announcements enable row level security;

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

-- Transactions: officers enter, all members read
create policy "members read transactions"
  on public.transactions for select
  to authenticated
  using (true);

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
