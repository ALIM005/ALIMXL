-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per e-mail address that has started the free trial.
create table if not exists public.license_trials (
  email       text primary key,
  user_id     text not null,
  license_id  text not null,
  started_at  timestamptz not null,
  expires_at  timestamptz not null
);

-- No policies on purpose: only the server (service-role key) can read or write this table.
alter table public.license_trials enable row level security;
