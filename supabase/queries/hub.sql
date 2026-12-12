-- Aurathletics: simple queries for key statistics.
--
-- Read-only. Each one answers one question. Paste one into the Supabase SQL editor of the Aura project
-- (project `kyecdnoayoqpvulceupv`) and run it. None of them changes anything.
-- In the SQL editor you read as the database owner, so you see every row. In the app you see what your account may see.

-- 1. How many accounts are there, and how many are new?
-- Use it to follow growth. An account is made when someone signs in for the first time.
select count(*) as accounts,
       count(*) filter (where created_at >= now() - interval '7 days') as new_last_7_days,
       count(*) filter (where created_at >= now() - interval '28 days') as new_last_28_days
from public.profiles;

-- 2. New accounts for each week of the last 12 weeks.
-- Use it to see when people joined: after a course started, after you shared a link.
select date_trunc('week', created_at)::date as week_starting, count(*) as new_accounts
from public.profiles
where created_at >= now() - interval '12 weeks'
group by 1 order by 1;

-- 3. How many athletes finished a session each week, and how many sessions?
-- Use it to follow activity. It counts sessions finished in the app only.
select date_trunc('week', finished_at)::date as week_starting,
       count(distinct athlete_id) as athletes_who_trained,
       count(*) as sessions_finished
from public.workout_logs
where finished_at >= now() - interval '12 weeks'
group by 1 order by 1;

-- 4. Who has stopped? Athletes who trained before and not in the last 14 days.
-- Use it to see who to ask. It shows that they stopped recording, not why.
select p.name, max(l.finished_at)::date as last_session, (now()::date - max(l.finished_at)::date) as days_away
from public.workout_logs l join public.profiles p on p.id = l.athlete_id
where l.finished_at is not null
group by p.id, p.name
having max(l.finished_at) < now() - interval '14 days'
order by days_away desc;

-- 5. Each course: how many are enrolled, and how many of them trained in the last 28 days?
-- Use it to compare courses. Small courses differ by chance.
select c.title, c.status,
       count(distinct e.athlete_id) as enrolled,
       count(distinct l.athlete_id) as trained_last_28_days
from public.courses c
left join public.course_enrollments e on e.course_id = c.id and e.status = 'active'
left join public.workout_logs l on l.athlete_id = e.athlete_id and l.finished_at >= now() - interval '28 days'
where c.status <> 'draft'
group by c.id, c.title, c.status
order by enrolled desc;

-- 6. Results recorded in the last 28 days, by how they are known.
-- Use it to see how much is verified by a coach and how much is the athlete's own word.
-- 'estimated' comes from the welcome questions and is not a result.
select tier, count(*) as results
from public.evidence
where performed_at >= now() - interval '28 days'
group by tier order by results desc;

-- 7. The research: how many started and finished The Why Behind Movement?
-- Your own test runs (source 'test') are left out.
select count(*) as started,
       count(*) filter (where status = 'completed') as finished,
       round(100.0 * count(*) filter (where status = 'completed') / nullif(count(*), 0)) as completion_percent,
       percentile_cont(0.5) within group (order by seconds) filter (where status = 'completed') as median_seconds
from public.research_responses
where study = 'why-1' and coalesce(source, '') <> 'test';

-- 8. Which universes were chosen, and which were ranked first?
-- Use it to see what attracts interest. With few participants a difference can be chance.
select w as universe,
       count(*) as chosen_by,
       count(*) filter (where r.ranking[1] = w) as ranked_first_by
from public.research_responses r, unnest(r.picked) as w
where r.study = 'why-1' and coalesce(r.source, '') <> 'test'
group by w order by chosen_by desc;

-- 9. Where do people stop in the research? How many reached each step.
-- Use it to find a question where many stop.
select step as reached_step, count(*) as responses
from public.research_responses
where study = 'why-1' and coalesce(source, '') <> 'test' and status = 'started'
group by step order by step;

-- 10. The hub's own records: how many of each kind, by status.
-- Use it to see your open work. (Needs migration 0021.)
select kind, status, count(*) as records
from public.hub_items
where deleted_at is null
group by kind, status order by kind, status;

-- 11. The history of one project. Replace the name between the quotes.
-- Use it to read back what happened to a project, in order. (Needs migration 0021.)
select e.at, e.type, e.text
from public.hub_events e join public.hub_items i on i.id = e.item_id
where i.title = 'Name of the project'
order by e.at;
