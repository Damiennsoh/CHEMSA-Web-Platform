-- CHEMSA database schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- or via `supabase db push` once the project is linked.

create type membership_status as enum ('active', 'inactive', 'pending');
create type academic_level as enum ('Freshman', 'Sophomore', 'Junior', 'Senior');
create type transaction_type as enum ('income', 'expenditure');

create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  student_id text unique,
  academic_level academic_level,
  year_of_admission integer,
  status membership_status not null default 'pending',
  email text not null,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  type transaction_type not null,
  category text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  description text,
  date date not null default current_date,
  recorded_by uuid references auth.users (id),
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

-- Row Level Security
alter table public.members enable row level security;
alter table public.transactions enable row level security;

-- Members can read their own record; executives/admins manage all
create policy "members read own record"
  on public.members for select
  to authenticated
  using (id = auth.uid() or status = 'active');

create policy "execs manage members"
  on public.members for all
  to authenticated
  using (exists (
    select 1 from public.members m
    where m.id = auth.uid() and m.status = 'active'
  ))
  with check (exists (
    select 1 from public.members m
    where m.id = auth.uid() and m.status = 'active'
  ));

create policy "members read transactions"
  on public.transactions for select
  to authenticated
  using (true);

create policy "execs manage transactions"
  on public.transactions for all
  to authenticated
  using (exists (
    select 1 from public.members m
    where m.id = auth.uid() and m.status = 'active'
  ))
  with check (exists (
    select 1 from public.members m
    where m.id = auth.uid() and m.status = 'active'
  ));
