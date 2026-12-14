create table if not exists email_messages (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  to_addrs jsonb not null default '[]',
  cc_addrs jsonb,
  bcc_addrs jsonb,
  subject text not null default '',
  html text not null default '',
  status text not null default 'draft'
    check (status in ('draft','queued','sent','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_messages_user_idx
  on email_messages (user_id, status, updated_at desc);
alter table email_messages enable row level security;
