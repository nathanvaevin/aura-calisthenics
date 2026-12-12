-- The Why Behind Movement: what people answer in a research experience, kept apart from their training.
--
-- Someone opens a link, agrees, and answers questions about why they train and which worlds they like. They need no
-- account. Two tables hold it, and neither is part of anyone's training record:
--
--   research_responses   one row for each time someone goes through it: the answers, what they chose and ranked,
--                        how far they came, and that they agreed. No name, no account.
--   research_contacts    only for someone who asked to be invited to try new things: a name and an address, and
--                        their account if they chose to say which it is. Joined to answers by the participant id.
--
-- Nobody reads either table except an admin. Nobody writes them directly: a visitor's device calls the functions
-- below, which store nothing without consent, and change a response only for the device that started it (it holds
-- the response's key). A participant can delete what they sent from that same device.
--
-- Nothing stored is changed. Safe to run twice.

create table if not exists public.research_responses (
  id uuid primary key,
  participant_id uuid not null,
  study text not null check (length(study) between 1 and 40),
  write_key uuid not null,
  status text not null default 'started' check (status in ('started', 'completed')),
  consent boolean not null check (consent),
  consent_version text not null check (length(consent_version) between 1 and 60),
  consent_at timestamptz not null default now(),
  step integer not null default 0 check (step between 0 and 200),
  steps integer not null default 0 check (steps between 0 and 200),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 40000),
  picked text[] not null default '{}' check (cardinality(picked) <= 40),
  ranking text[] not null default '{}' check (cardinality(ranking) <= 40),
  rejected text[] not null default '{}' check (cardinality(rejected) <= 40),
  blend jsonb check (blend is null or (jsonb_typeof(blend) = 'object' and pg_column_size(blend) <= 1000)),
  source text check (source is null or length(source) <= 40),
  seconds integer check (seconds is null or seconds between 0 and 86400),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index if not exists research_responses_study on public.research_responses (study, started_at desc);
create index if not exists research_responses_participant on public.research_responses (participant_id);

create table if not exists public.research_contacts (
  participant_id uuid primary key,
  study text not null check (length(study) between 1 and 40),
  name text check (name is null or length(name) <= 80),
  email text check (email is null or length(email) <= 160),
  athlete_id uuid references public.profiles (id) on delete set null,
  invite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.research_responses enable row level security;
alter table public.research_contacts enable row level security;

drop policy if exists research_responses_admin_read on public.research_responses;
create policy research_responses_admin_read on public.research_responses for select to authenticated using (public.has_role('admin'));
drop policy if exists research_responses_admin_delete on public.research_responses;
create policy research_responses_admin_delete on public.research_responses for delete to authenticated using (public.has_role('admin'));
drop policy if exists research_contacts_admin_read on public.research_contacts;
create policy research_contacts_admin_read on public.research_contacts for select to authenticated using (public.has_role('admin'));
drop policy if exists research_contacts_admin_delete on public.research_contacts;
create policy research_contacts_admin_delete on public.research_contacts for delete to authenticated using (public.has_role('admin'));

revoke all on public.research_responses, public.research_contacts from anon, authenticated;
grant select, delete on public.research_responses, public.research_contacts to authenticated;

-- A list of short words (ids of worlds), from the device's JSON. Anything else is refused.
create or replace function public.research_words(j jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(left(w, 40)), '{}') from jsonb_array_elements_text(case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end) w;
$$;

-- Save a response as it stands: the first call makes it, later calls from the same device bring it up to date.
-- Returns its status. Without consent it stores nothing and says so.
create or replace function public.research_save(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := (p->>'id')::uuid;
  v_key uuid := (p->>'key')::uuid;
  v_done boolean := p->>'status' = 'completed';
  v_was public.research_responses%rowtype;
begin
  if coalesce((p->>'consent')::boolean, false) is not true then
    raise exception 'research: no consent, nothing stored';
  end if;
  if v_id is null or v_key is null or (p->>'participant') is null then
    raise exception 'research: incomplete';
  end if;
  if octet_length(p::text) > 60000 then
    raise exception 'research: too large';
  end if;

  select * into v_was from public.research_responses where id = v_id;
  if found and v_was.write_key <> v_key then
    raise exception 'research: not this device''s response';
  end if;

  if not found then
    insert into public.research_responses (id, participant_id, study, write_key, status, consent, consent_version, step, steps, answers, picked, ranking, rejected, blend, source, seconds, submitted_at)
    values (
      v_id, (p->>'participant')::uuid, p->>'study', v_key, case when v_done then 'completed' else 'started' end,
      true, p->>'consentVersion', coalesce((p->>'step')::integer, 0), coalesce((p->>'steps')::integer, 0),
      coalesce(p->'answers', '{}'::jsonb), public.research_words(p->'picked'), public.research_words(p->'ranking'), public.research_words(p->'rejected'),
      nullif(p->'blend', 'null'::jsonb), nullif(left(p->>'source', 40), ''), (p->>'seconds')::integer, case when v_done then now() end
    );
  else
    update public.research_responses set
      -- Once completed it stays completed, and keeps the moment it was handed in.
      status = case when v_was.status = 'completed' or v_done then 'completed' else 'started' end,
      submitted_at = coalesce(v_was.submitted_at, case when v_done then now() end),
      step = greatest(v_was.step, coalesce((p->>'step')::integer, 0)),
      steps = coalesce((p->>'steps')::integer, v_was.steps),
      answers = coalesce(p->'answers', v_was.answers),
      picked = public.research_words(p->'picked'), ranking = public.research_words(p->'ranking'), rejected = public.research_words(p->'rejected'),
      blend = nullif(p->'blend', 'null'::jsonb),
      seconds = coalesce((p->>'seconds')::integer, v_was.seconds),
      updated_at = now()
    where id = v_id;
  end if;
  return (select status from public.research_responses where id = v_id);
end;
$$;

-- Someone asks to be invited, or takes that back. Only with a response of theirs to show for it.
create or replace function public.research_contact(p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_participant uuid;
  v_study text;
  v_name text := nullif(btrim(left(p->>'name', 80)), '');
  v_email text := nullif(btrim(left(p->>'email', 160)), '');
  v_invite boolean := coalesce((p->>'invite')::boolean, false);
begin
  select participant_id, study into v_participant, v_study from public.research_responses
    where id = (p->>'id')::uuid and write_key = (p->>'key')::uuid;
  if v_participant is null then
    raise exception 'research: not this device''s response';
  end if;
  if not v_invite then
    delete from public.research_contacts where participant_id = v_participant;
    return false;
  end if;
  insert into public.research_contacts (participant_id, study, name, email, athlete_id, invite)
  values (v_participant, v_study, v_name, v_email, case when coalesce((p->>'account')::boolean, false) then auth.uid() end, true)
  on conflict (participant_id) do update set
    name = excluded.name, email = excluded.email, athlete_id = excluded.athlete_id, invite = true, updated_at = now();
  return true;
end;
$$;

-- A participant takes their answers back: the response goes, and their contact too when nothing else of theirs is left.
create or replace function public.research_withdraw(p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_participant uuid;
begin
  delete from public.research_responses where id = (p->>'id')::uuid and write_key = (p->>'key')::uuid
    returning participant_id into v_participant;
  if v_participant is null then
    return false;
  end if;
  delete from public.research_contacts c where c.participant_id = v_participant
    and not exists (select 1 from public.research_responses r where r.participant_id = v_participant);
  return true;
end;
$$;

revoke all on function public.research_save(jsonb), public.research_contact(jsonb), public.research_withdraw(jsonb) from public;
grant execute on function public.research_save(jsonb), public.research_contact(jsonb), public.research_withdraw(jsonb) to anon, authenticated;
grant execute on function public.research_words(jsonb) to anon, authenticated;
