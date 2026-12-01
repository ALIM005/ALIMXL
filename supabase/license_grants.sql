-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per paid license granted by the admin (a renewal adds a new row).
create table if not exists public.license_grants (
  license_id  text primary key,
  email       text not null,
  plan        text not null default 'pro',
  started_at  timestamptz not null,
  days        integer not null check (days between 1 and 3660),
  expires_at  timestamptz not null,
  status      text not null default 'active' check (status in ('active', 'revoked')),
  note        text not null default '',
  created_at  timestamptz not null default now()
);

create index if not exists license_grants_email_idx on public.license_grants (email);

-- No policies on purpose: only the server (service-role key) can read or write this table.
alter table public.license_grants enable row level security;
