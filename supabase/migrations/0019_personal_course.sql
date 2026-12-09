-- A course of one's own: self-paced, and worked out for each athlete.
--
-- A coach can offer a course that has no calendar and no written sessions (for alumni of a class, say). An athlete
-- in it first sees how far they are in the skill tree, then states their goals and what to focus on next, and the
-- app gives them ten weeks of their own, built from their results. Nothing of those weeks is stored: the app works
-- them out whenever the course is shown. Two things are stored:
--
--   courses.personal            the course is of this kind
--   course_enrollments.plan     what one athlete stated when their weeks were built: goals, areas of focus,
--                               sessions a week, when, and how many times they have started
--
-- The plan is the athlete's own statement. Their coach reads it, as a coach reads everything of a student's; only
-- the athlete writes it. A coach who adds a student, or changes an enrolment's status, leaves the plan as it is.
--
-- Nothing stored is changed. Safe to run twice.

alter table public.courses add column if not exists personal boolean not null default false;

alter table public.course_enrollments
  add column if not exists plan jsonb
    check (plan is null or (jsonb_typeof(plan) = 'object' and pg_column_size(plan) <= 2000));

create or replace function public.keep_plan_own() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.plan is not null and auth.uid() is distinct from new.athlete_id then new.plan := null; end if;
  elsif new.plan is distinct from old.plan and auth.uid() is distinct from old.athlete_id then
    new.plan := old.plan;
  end if;
  return new;
end;
$$;

drop trigger if exists enrollment_plan_own on public.course_enrollments;
create trigger enrollment_plan_own before insert or update on public.course_enrollments
  for each row execute function public.keep_plan_own();
