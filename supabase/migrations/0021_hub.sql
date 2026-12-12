-- The Management & Intelligence Hub: the owner's own records, and a count of the platform.
--
-- The hub reads athletes' training through what a coach may already see; it writes none of it. What it does write is
-- its own: campaigns, projects, tasks, milestones, decisions, experiments, insights and weekly reviews. They are one
-- kind of thing with a `kind`, so a new kind of record needs no new table:
--
--   hub_items    one row for each record: what it is, its words, status, priority, what it belongs to, when it is
--                due, and what only its kind has (`data`). Removed ones stay as a row with `deleted_at`.
--   hub_links    two records that belong together: an insight and the project it became, a project and its experiment.
--   hub_events   an item's history: made, status changed, linked, measured, a note. Only ever added to.
--
-- Each row has an owner. For now only an admin may have rows, and sees only their own: the place where a coach's or
-- an organisation's hub would be let in is the two `has_role('admin')` checks below, and nothing else.
--
-- hub_platform() gives an admin a few counts of the whole platform (accounts, new accounts by week, accounts that
-- trained, enrolments). Counts only: no names, no rows of anyone's.
--
-- Nothing stored is changed. Safe to run twice.

create table if not exists public.hub_items (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (length(kind) between 1 and 40),
  title text not null default '' check (length(title) <= 300),
  body text not null default '' check (length(body) <= 20000),
  status text not null check (length(status) between 1 and 40),
  priority smallint not null default 0 check (priority between 0 and 3),
  parent_id uuid references public.hub_items (id) on delete set null,
  due date,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists hub_items_owner on public.hub_items (owner_id, kind);
create index if not exists hub_items_parent on public.hub_items (parent_id);

create table if not exists public.hub_links (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  from_id uuid not null references public.hub_items (id) on delete cascade,
  to_id uuid not null references public.hub_items (id) on delete cascade,
  rel text not null default 'from' check (length(rel) between 1 and 40),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create index if not exists hub_links_from on public.hub_links (from_id);
create index if not exists hub_links_to on public.hub_links (to_id);

create table if not exists public.hub_events (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_id uuid not null references public.hub_items (id) on delete cascade,
  at timestamptz not null default now(),
  type text not null check (length(type) between 1 and 40),
  text text not null default '' check (length(text) <= 4000)
);
create index if not exists hub_events_item on public.hub_events (item_id, at);

alter table public.hub_items enable row level security;
alter table public.hub_links enable row level security;
alter table public.hub_events enable row level security;

-- Items: an admin reads, adds and changes their own. Nothing is deleted: a removed item keeps its row.
drop policy if exists hub_items_read on public.hub_items;
create policy hub_items_read on public.hub_items for select to authenticated using (owner_id = auth.uid() and public.has_role('admin'));
drop policy if exists hub_items_insert on public.hub_items;
create policy hub_items_insert on public.hub_items for insert to authenticated with check (owner_id = auth.uid() and public.has_role('admin'));
drop policy if exists hub_items_update on public.hub_items;
create policy hub_items_update on public.hub_items for update to authenticated using (owner_id = auth.uid() and public.has_role('admin')) with check (owner_id = auth.uid() and public.has_role('admin'));

-- Links: read, added and taken away by their owner.
drop policy if exists hub_links_read on public.hub_links;
create policy hub_links_read on public.hub_links for select to authenticated using (owner_id = auth.uid() and public.has_role('admin'));
drop policy if exists hub_links_insert on public.hub_links;
create policy hub_links_insert on public.hub_links for insert to authenticated with check (owner_id = auth.uid() and public.has_role('admin'));
drop policy if exists hub_links_delete on public.hub_links;
create policy hub_links_delete on public.hub_links for delete to authenticated using (owner_id = auth.uid() and public.has_role('admin'));

-- History: read and added to. There is no policy to change or delete an event, so nobody can.
drop policy if exists hub_events_read on public.hub_events;
create policy hub_events_read on public.hub_events for select to authenticated using (owner_id = auth.uid() and public.has_role('admin'));
drop policy if exists hub_events_insert on public.hub_events;
create policy hub_events_insert on public.hub_events for insert to authenticated with check (owner_id = auth.uid() and public.has_role('admin'));

revoke all on public.hub_items, public.hub_links, public.hub_events from anon, authenticated;
grant select, insert, update on public.hub_items to authenticated;
grant select, insert, delete on public.hub_links to authenticated;
grant select, insert on public.hub_events to authenticated;

-- The platform in a few counts, for an admin. Nobody else gets anything, and nobody gets a row of anyone's.
create or replace function public.hub_platform() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role('admin') then
    raise exception 'hub: admins only';
  end if;
  return jsonb_build_object(
    'generated_at', now(),
    'accounts', (select count(*) from public.profiles),
    'new_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'new_28d', (select count(*) from public.profiles where created_at >= now() - interval '28 days'),
    'trained_7d', (select count(distinct athlete_id) from public.workout_logs where finished_at >= now() - interval '7 days'),
    'trained_28d', (select count(distinct athlete_id) from public.workout_logs where finished_at >= now() - interval '28 days'),
    'trained_ever', (select count(distinct athlete_id) from public.workout_logs where finished_at is not null),
    'sessions_28d', (select count(*) from public.workout_logs where finished_at >= now() - interval '28 days'),
    'enrolled', (select count(distinct athlete_id) from public.course_enrollments where status = 'active'),
    'courses_active', (select count(*) from public.courses where status = 'active'),
    'coaches', (select count(*) from public.profiles where 'coach' = any (roles)),
    'by_week', coalesce((
      select jsonb_agg(jsonb_build_object('week', w, 'accounts', n) order by w)
      from (select date_trunc('week', created_at)::date as w, count(*) as n from public.profiles where created_at >= now() - interval '26 weeks' group by 1) t
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.hub_platform() from public;
grant execute on function public.hub_platform() to authenticated;
