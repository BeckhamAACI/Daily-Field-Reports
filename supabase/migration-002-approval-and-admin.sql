-- Daily Field Reports — Migration 002: account approval + admin controls
-- Run this in Supabase SQL Editor AFTER schema.sql. Safe to run once.

-- 1. A profile row for every signed-up user: are they approved, are they an admin.
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  approved    boolean not null default false,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 2. Auto-create a profile (unapproved, non-admin) whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, approved, is_admin)
  values (new.id, new.email, false, false)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Profiles RLS: users may only ever read their OWN row. No one can update
--    their own approved/is_admin flags from the browser — that only happens
--    through the admin API routes, which use the service role key server-side.
alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- 4. Replace the reports policies from schema.sql: now require an APPROVED
--    profile to read or write reports, and require an ADMIN profile to delete.
drop policy if exists "Authenticated users can read all reports" on public.reports;
create policy "Approved users can read all reports"
  on public.reports for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.approved = true));

drop policy if exists "Authenticated users can insert reports" on public.reports;
create policy "Approved users can insert reports"
  on public.reports for insert
  to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.approved = true));

drop policy if exists "Authenticated users can update reports" on public.reports;
create policy "Approved users can update reports"
  on public.reports for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.approved = true));

drop policy if exists "Authenticated users can delete reports" on public.reports;
create policy "Only admins can delete reports"
  on public.reports for delete
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));

-- 5. IMPORTANT — make yourself an admin (and anyone else, e.g. your dad).
--    You must sign up / already have an account in the app FIRST, then run:
--
--    update public.profiles set approved = true, is_admin = true
--    where email = 'you@example.com';
--
--    Repeat with a second line for any other admin's email address.
