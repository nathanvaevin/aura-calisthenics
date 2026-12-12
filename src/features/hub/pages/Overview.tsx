/**
 * The hub's first screen (the fifth brief, §2): how many athletes there are, who trains, what moved against the
 * period before, and what work is open. Every figure is calculated from what the device holds (`metrics.ts`) or
 * asked of the server; where there is none, the tile says why instead of showing a number.
 */
import { useEffect, useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { cx } from '@/lib/format'
import { useSnapshot } from '../data/useHubData'
import { useHub } from '../data/hubStore'
import { loadPlatform, useHubCloud } from '../data/hubCloud'
import { PROBLEMS, counted, useResearchData } from '../data/researchData'
import { athletesIn, change, earliest, groupOf, liveCourses, metricById, weekly } from '../model/metrics'
import { KINDS, PRIORITIES, byPriority, isOpen, ofKind, statusOf, type HubItem } from '../model/items'
import { rangeLabel, shortDay } from '../model/time'
import { show } from '../model/types'
import { BasisTag, Bars, Button, Columns, Delta, Empty, GroupPick, How, Page, Panel, Pill, RangePick, Tile, useFilters } from '../ui'

/** The tiles, in reading order. Those in `STILL` are a state today, not a count over the period: no change, no trend. */
const TILES = ['athletes', 'active', 'new', 'sessions', 'enrolled', 'attendance', 'skills', 'inactive'] as const
const STILL = new Set(['athletes', 'enrolled'])
/** What "What changed" looks through: everything that is a figure for a period. */
const MOVERS = ['new', 'active', 'sessions', 'perWeek', 'returning', 'attendance', 'assessed', 'results', 'verified', 'skills', 'inactive', 'feedback'] as const
/** Below this a figure is too small for its change to mean anything: 1 → 2 is not "doubled". */
const FLOOR: Record<string, number> = { count: 3, days: 3, percent: 10, perWeek: 0.5, points: 1 }

/** A tile for a figure that is not one of the measurements: a count asked of the server, or one from research. */
function PlainTile({ id, label, value, sub, note, how, action, className }: { id: string; label: string; value: string | null; sub?: string; note?: string; how: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div data-tile={id} className={cx('card flex min-w-0 flex-col p-3.5 lg:p-4', className)}>
      <span className="flex items-start justify-between gap-2"><span className="text-[12px] leading-snug text-ink-2">{label}</span><How>{how}</How></span>
      <span className="mt-1.5 flex items-baseline gap-2">
        <span className="text-[26px] leading-none font-medium tracking-tight" data-value>{value ?? '–'}</span>
        {value !== null && sub && <span className="text-[12px] text-ink-3">{sub}</span>}
      </span>
      <span className="mt-1.5 min-h-[18px] text-[11.5px] leading-snug text-ink-3" data-note>{note}</span>
      {action && <span className="mt-1.5">{action}</span>}
    </div>
  )
}

function WorkRow({ item, onOpen }: { item: HubItem; onOpen: () => void }) {
  return (
    <button onClick={onOpen} data-work={item.id} className="pressable flex w-full items-center gap-3 border-t border-line/60 py-2.5 text-left first:border-t-0">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px]">{item.title || `${KINDS[item.kind].name} without a name`}</span>
        <span className="mt-0.5 block text-[11.5px] text-ink-3">{statusOf(item).label}{item.due ? ` · due ${shortDay(new Date(`${item.due}T00:00:00`))}` : ''}</span>
      </span>
      {item.priority > 0 && <Pill tone={item.priority === 3 ? 'warn' : 'quiet'}>{PRIORITIES[item.priority]}</Pill>}
      <ChevronRight size={15} className="shrink-0 text-ink-3" />
    </button>
  )
}

export default function Overview() {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const first = useMemo(() => earliest(snap), [snap])
  const { preset, setPreset, group, setGroup, range, label } = useFilters(snap.now, first)
  const courses = useMemo(() => liveCourses(snap), [snap])
  const compare = preset !== 'all'

  // The platform's counts and the research responses are asked for once, when the hub's first screen opens.
  const platform = useHubCloud((s) => s.platform), platformStatus = useHubCloud((s) => s.platformStatus)
  useEffect(() => { void loadPlatform() }, [snap.sample])
  const research = useResearchData()
  useEffect(() => { if (useResearchData.getState().status === 'idle') void useResearchData.getState().load(snap.sample) }, [snap.sample])

  const tiles = useMemo(() => TILES.map((id) => {
    const c = change(id, snap, range, group), still = STILL.has(id)
    return { def: metricById[id], measure: c.now, diff: still || !compare ? undefined : c.diff, trend: still ? undefined : weekly(id, snap, 8, group).map((w) => w.measure.value) }
  }), [snap, range, group, compare])

  const weeks = useMemo(() => {
    const point = (w: { range: typeof range; measure: { value: number | null } }) => ({ label: shortDay(w.range.from), value: w.measure.value, tip: rangeLabel(w.range) })
    return { sessions: weekly('sessions', snap, 12, group).map(point), active: weekly('active', snap, 12, group).map(point) }
  }, [snap, group])

  const moved = useMemo(() => {
    if (!compare) return []
    return MOVERS.flatMap((id) => {
      const def = metricById[id], c = change(id, snap, range, group)
      if (c.diff === null || Math.abs(c.diff) < 0.05) return []
      return [{ def, ...c, diff: c.diff, score: Math.abs(c.diff) / Math.max(Math.abs(c.was.value ?? 0), FLOOR[def.unit] ?? 1) }]
    }).sort((a, b) => b.score - a.score).slice(0, 5)
  }, [snap, range, group, compare])

  const items = useHub((s) => s.items)
  const work = useMemo(() => ({
    decisions: ofKind(items, 'decision').filter((i) => i.status === 'open').sort(byPriority),
    projects: ofKind(items, 'project').filter(isOpen).sort(byPriority),
    tasks: ofKind(items, 'task').filter(isOpen).sort(byPriority),
  }), [items])
  const openWork = work.decisions.length + work.projects.length + work.tasks.length

  const responses = counted(research.responses), finished = responses.filter((r) => r.status === 'completed').length
  const researchProblem = research.status === 'ok' ? null : research.status === 'idle' || research.status === 'loading' ? 'Asking the server…' : PROBLEMS[research.status]
  const openResearch = <button onClick={() => navigate('/hub/research/why-1')} data-open-research className="pressable inline-flex items-center gap-1 text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink">Open the research</button>

  const noAccounts: Record<string, string> = {
    idle: 'Asking the server…',
    local: snap.sample ? 'The sample world has no platform to count.' : 'No account is signed in on this device, so the server cannot be asked.',
    unavailable: 'The database step 0021 has not been run yet, so the server cannot count accounts.',
    offline: 'The server could not be reached.',
  }

  return (
    <Page
      eyebrow="Overview"
      title="What is happening"
      lead={<span data-period>{label} · {group === 'all' ? 'all athletes' : courses.find((c) => groupOf(c) === group)?.title ?? 'one course'}</span>}
      actions={<><RangePick value={preset} onChange={setPreset} /><GroupPick value={group} onChange={setGroup} courses={courses} /></>}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tiles="athletes">
        {tiles.map((t) => <Tile key={t.def.id} def={t.def} measure={t.measure} diff={t.diff} trend={t.trend} />)}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" data-tiles="platform">
        <PlainTile
          id="accounts" label="Registered accounts, whole platform" className="col-span-2 lg:col-span-1"
          value={platformStatus === 'ok' && platform ? platform.accounts.toLocaleString('en-US') : null}
          note={platformStatus === 'ok' && platform ? `${platform.new_28d} new in 28 days · ${platform.trained_28d} trained in 28 days` : noAccounts[platformStatus]}
          how="Every account on the platform, counted by the server for an admin: also people who are in none of your courses. Counts only, no names. It does not follow the period or the group chosen above."
        />
        <PlainTile
          id="research-participants" label="Research participants"
          value={research.status === 'ok' ? String(responses.length) : null}
          note={researchProblem ?? (research.sample ? 'Sample responses. The Why Behind Movement.' : 'The Why Behind Movement. Your own test runs are left out.')}
          how="People who agreed and began The Why Behind Movement: one for each time the research was gone through. Your own test runs are not counted. It does not follow the period or the group chosen above."
          action={openResearch}
        />
        <PlainTile
          id="research-completion" label="Research completion"
          value={research.status === 'ok' && responses.length ? `${Math.round((100 * finished) / responses.length)}%` : null}
          sub={`${finished} of ${responses.length}`}
          note={researchProblem ?? (responses.length ? undefined : 'Nobody has begun it yet.')}
          how="Of the people who began the research, the share who reached the end and handed it in."
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="sessions-week" title="Sessions finished a week" right="Last 12 weeks" how={metricById.sessions.how}>
          <Columns name="Sessions finished a week" points={weeks.sessions} partial />
        </Panel>
        <Panel id="active-week" title="Active athletes a week" right="Last 12 weeks" how={metricById.active.how}>
          <Columns name="Active athletes a week" points={weeks.active} partial />
        </Panel>
      </div>

      <Panel id="courses" title="Course participation" how="Athletes enrolled in each course that is not a draft, whatever the state of the enrolment. Touch a course to see the figures above for that course alone.">
        {courses.length ? (
          <Bars name="Athletes enrolled in each course" rows={courses.map((c) => ({ id: c.id, label: `${c.title}${c.personal ? ' · a course of one’s own' : ''}${c.status === 'archived' ? ' · archived' : ''}`, value: athletesIn(snap, groupOf(c)).length, onClick: () => setGroup(group === groupOf(c) ? 'all' : groupOf(c)) }))} />
        ) : <Empty title="No course yet">A course appears here once it is active.</Empty>}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="changed" title="What changed" right={compare ? 'Against the period before' : undefined} how="The measurements that moved most against the period of the same length just before this one, largest relative change first. It says what moved, not why.">
          {!compare ? <p className="text-[12.5px] text-ink-3">All time has no period before it. Choose a shorter period to see what changed.</p>
            : moved.length === 0 ? <p className="text-[12.5px] text-ink-3">Nothing moved against the period before.</p>
            : (
              <ul>
                {moved.map((m) => (
                  <li key={m.def.id} data-moved={m.def.id} className="flex items-center gap-3 border-t border-line/60 py-2.5 first:border-t-0">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">{m.def.name}{m.def.basis !== 'measured' && <BasisTag basis={m.def.basis} />}</span>
                      <span className="mt-0.5 block text-[11.5px] text-ink-3">{show(m.now.value, m.def.unit)} now · {show(m.was.value, m.def.unit)} before</span>
                    </span>
                    <Delta diff={m.diff} unit={m.def.unit} upGood={m.def.upGood} />
                  </li>
                ))}
              </ul>
            )}
        </Panel>

        <Panel id="work" title="Open work" right={openWork ? <button onClick={() => navigate('/hub/projects')} className="pressable text-ink-2 hover:text-ink">All projects</button> : undefined}>
          {openWork === 0 ? (
            <Empty title="No open work" action={<Button id="to-projects" onClick={() => navigate('/hub/projects')}>Go to projects</Button>}>Decisions waiting for you, projects and tasks appear here.</Empty>
          ) : (
            <div className="space-y-4">
              {([['decisions', 'Decisions waiting for you'], ['projects', 'Projects'], ['tasks', 'Tasks']] as const).map(([key, name]) => work[key].length > 0 && (
                <div key={key} data-work-group={key}>
                  <div className={cx('font-mono text-[10px] tracking-[0.12em] uppercase', key === 'decisions' ? 'text-warn' : 'text-ink-3')}>{name} · {work[key].length}</div>
                  <div className="mt-1">{work[key].slice(0, 4).map((i) => <WorkRow key={i.id} item={i} onOpen={() => navigate(`/hub/item/${i.id}`)} />)}</div>
                  {work[key].length > 4 && <p className="mt-1 text-[11.5px] text-ink-3">{work[key].length - 4} more</p>}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </Page>
  )
}
