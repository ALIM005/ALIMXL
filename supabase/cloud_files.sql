-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.cloud_files (
  user_id     text not null,
  id          text not null,
  kind        text not null default 'workbook',
  name        text not null,
  data        jsonb not null,
  size_bytes  integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists cloud_files_user_updated
  on public.cloud_files (user_id, updated_at desc);

-- No policies on purpose: only the server (service-role key) can access this table.
alter table public.cloud_files enable row level security;
