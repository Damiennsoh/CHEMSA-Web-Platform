-- ============================================================
-- CHEMUSA incremental migration
-- Run once in Supabase Dashboard > SQL Editor.
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE.
-- ============================================================

-- 1. Notification tracking
alter table public.members
  add column if not exists last_announcement_read_at timestamptz;

-- 2. Admin-editable finance categories
create table if not exists public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  type transaction_type not null,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (type, name)
);

insert into public.finance_categories (type, name) values
  ('income','Membership Dues'),('income','Fundraising'),('income','Donations'),
  ('income','Event Fees'),('income','Project Income'),('income','Other Income'),
  ('expenditure','Events'),('expenditure','Transportation'),('expenditure','Printing'),
  ('expenditure','Equipment/Materials'),('expenditure','Projects'),
  ('expenditure','Administrative'),('expenditure','Other')
on conflict do nothing;

alter table public.finance_categories enable row level security;

drop policy if exists "members read finance categories" on public.finance_categories;
create policy "members read finance categories"
  on public.finance_categories for select to authenticated using (true);

drop policy if exists "admins manage finance categories" on public.finance_categories;
create policy "admins manage finance categories"
  on public.finance_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 3. Admin helper
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.members m where m.id = auth.uid() and m.status='active' and m.role='admin');
$$;

-- 4. Member field protection (admin-only approvals/roles)
create or replace function public.protect_member_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if (old.status = 'pending' and new.status = 'active') or new.role is distinct from old.role then
    if not public.is_admin() then raise exception 'Only admins can approve members or change roles'; end if;
    return new;
  end if;
  if not public.is_officer() then
    if new.status is distinct from old.status or new.committee_role is distinct from old.committee_role or new.student_id is distinct from old.student_id then
      raise exception 'Only officers can modify official member fields';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_member_fields on public.members;
create trigger protect_member_fields before update on public.members for each row execute function public.protect_member_fields();

-- 5. Signup trigger function (stores registration fields)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (id, full_name, student_id, academic_level, year_of_admission, email)
  values (new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'student_id', ''),
    nullif(new.raw_user_meta_data ->> 'academic_level', '')::academic_level,
    nullif(new.raw_user_meta_data ->> 'year_of_admission', '')::integer,
    new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Ensure the auth trigger exists (creates member row on signup)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Avatar storage
alter table public.members add column if not exists avatar_url text;
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true) on conflict (id) do nothing;

drop policy if exists "authenticated upload own avatar" on storage.objects;
create policy "authenticated upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "authenticated update own avatar" on storage.objects;
create policy "authenticated update own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars" on storage.objects for select using (bucket_id = 'avatars');

-- 7. Role-based finance visibility
alter table public.transactions
  add column if not exists payer_id uuid references public.members (id) on delete set null;

create or replace view public.financial_summary as
select
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::bigint as total_income,
  coalesce(sum(case when type = 'expenditure' then amount else 0 end), 0)::bigint as total_expenditure,
  coalesce(sum(case when type = 'income' then amount else -amount end), 0)::bigint as current_balance
from public.transactions
where public.is_officer();

grant select on public.financial_summary to authenticated;

drop policy if exists "read transactions" on public.transactions;
create policy "read transactions" on public.transactions for select to authenticated
  using (public.is_officer() or payer_id = auth.uid());

-- 8. Dues periods + payment tracking
create table if not exists public.dues_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  period_type text not null check (period_type in ('semester', 'year')),
  amount bigint not null,
  due_date date,
  active boolean not null default true,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.dues_periods enable row level security;

drop policy if exists "members read dues periods" on public.dues_periods;
create policy "members read dues periods"
  on public.dues_periods for select to authenticated using (true);

drop policy if exists "admins manage dues periods" on public.dues_periods;
create policy "admins manage dues periods"
  on public.dues_periods for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

alter table public.transactions
  add column if not exists dues_period_id uuid references public.dues_periods (id) on delete set null;
