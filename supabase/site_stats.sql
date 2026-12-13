-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.stat_counters (
  key   text primary key,
  value bigint not null default 0
);
insert into public.stat_counters (key, value) values
  ('total_visits', 0), ('unique_visitors', 0), ('installs', 0)
on conflict (key) do nothing;

create table if not exists public.stat_visitors (
  visitor_id uuid primary key,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

create table if not exists public.stat_installs (
  visitor_id   uuid primary key,
  installed_at timestamptz not null default now()
);

create table if not exists public.reviews (
  user_id      text primary key,
  display_name text not null check (char_length(display_name) between 1 and 60),
  rating       int  not null check (rating between 1 and 5),
  comment      text not null default '' check (char_length(comment) <= 1000),
  approved     boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- No policies on purpose: only the server (service-role key) can read or write.
alter table public.stat_counters enable row level security;
alter table public.stat_visitors enable row level security;
alter table public.stat_installs enable row level security;
alter table public.reviews       enable row level security;

create or replace function public.track_event(p_vid uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_kind = 'visit' then
    insert into stat_visitors (visitor_id) values (p_vid) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      update stat_counters set value = value + 1 where key = 'unique_visitors';
    else
      update stat_visitors set last_seen = now() where visitor_id = p_vid;
    end if;
    update stat_counters set value = value + 1 where key = 'total_visits';
  elsif p_kind = 'install' then
    insert into stat_installs (visitor_id) values (p_vid) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      update stat_counters set value = value + 1 where key = 'installs';
    end if;
  end if;
end $$;

create or replace function public.review_summary()
returns table (review_count bigint, avg_rating numeric)
language sql security definer set search_path = public as $$
  select count(*), coalesce(round(avg(rating)::numeric, 2), 0)
  from reviews where approved
$$;

revoke all on function public.track_event(uuid, text) from public, anon, authenticated;
revoke all on function public.review_summary() from public, anon, authenticated;
grant execute on function public.track_event(uuid, text) to service_role;
grant execute on function public.review_summary() to service_role;
