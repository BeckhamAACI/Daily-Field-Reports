-- Daily Field Reports — database schema
-- Run this once in your Supabase project's SQL Editor (see README.md, Step 2).

create extension if not exists pgcrypto;

create table if not exists public.reports (
  id                uuid primary key default gen_random_uuid(),
  project_number    text,
  project_name      text,
  report_date       date not null default current_date,
  preparer          text,
  foreman           text,
  weather_condition text,
  weather_temp      text,
  site_condition    text,
  weather_notes     text,
  crews             jsonb not null default '[]'::jsonb,
  extra_work        text,
  co_flag           boolean not null default false,
  subs              jsonb not null default '[]'::jsonb,
  toolbox_topic     text,
  safety_notes      text,
  incident_flag     boolean not null default false,
  incident_details  text,
  look_ahead        text,
  misc              text,
  search_blob       text,               -- flattened lowercase text of every field, for keyword search
  created_by        uuid references auth.users(id),
  created_by_email  text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists reports_date_idx on public.reports (report_date desc);
create index if not exists reports_project_idx on public.reports (project_number);
create index if not exists reports_search_idx on public.reports using gin (to_tsvector('english', coalesce(search_blob, '')));

-- Keep updated_at current on every edit.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Row Level Security: only signed-in users of your team may read or write.
-- Everyone who is logged in can see every report (it's a shared job log),
-- but no anonymous / logged-out access is allowed at all.
alter table public.reports enable row level security;

drop policy if exists "Authenticated users can read all reports" on public.reports;
create policy "Authenticated users can read all reports"
  on public.reports for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert reports" on public.reports;
create policy "Authenticated users can insert reports"
  on public.reports for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update reports" on public.reports;
create policy "Authenticated users can update reports"
  on public.reports for update
  to authenticated
  using (true);

drop policy if exists "Authenticated users can delete reports" on public.reports;
create policy "Authenticated users can delete reports"
  on public.reports for delete
  to authenticated
  using (true);
