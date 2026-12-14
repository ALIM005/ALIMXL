-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.share_mail_log (
  id          bigint generated always as identity primary key,
  user_id     text not null,
  recipients  integer not null,
  created_at  timestamptz not null default now()
);
create index if not exists share_mail_log_user_created
  on public.share_mail_log (user_id, created_at desc);
-- No policies on purpose: only the server (service-role key) can access this table.
alter table public.share_mail_log enable row level security;
