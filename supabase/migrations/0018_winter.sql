-- Winter Wonderland: the winter Aura and finish someone chose, and what their character wears.
--
-- A fourth universe (2026-12). Its Aura and finish are kept like those of the other three, a column each. What a
-- character has on is one small document: a slot (head, neck, hands…) to the thing worn there and its colourway. The
-- app knows which things exist and drops a name it does not know, so the database only checks that it is an object of
-- a sensible size.
--
-- Presentation only: nothing here is read by a rating. Nothing stored is changed. Safe to run twice.

alter table public.athlete_identity
  add column if not exists form_winter text check (length(form_winter) <= 40),
  add column if not exists finish_winter text check (length(finish_winter) <= 40),
  add column if not exists wear jsonb not null default '{}'::jsonb
    check (jsonb_typeof(wear) = 'object' and pg_column_size(wear) <= 2000);
