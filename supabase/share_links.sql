-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.share_links (
  token       text primary key,
  user_id     text not null,
  name        text not null,
  snapshot    jsonb not null,
  size_bytes  integer not null default 0,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked     boolean not null default false
);
create index if not exists share_links_user_created
  on public.share_links (user_id, created_at desc);
-- No policies on purpose: only the server (service-role key) can access this table.
alter table public.share_links enable row level security;
