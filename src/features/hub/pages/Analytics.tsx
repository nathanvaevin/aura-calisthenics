/**
 * How people use Aurathletics (the fifth brief, §4): how often they train, week by week, course by course, who
 * stopped, how results move, and which look they chose. Every panel says how its figure is calculated, and the
 * last one lists every measurement the hub has. Activity is what people did in the app: it is not a reason and
 * not a measure of motivation.
 */
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import type { Athlete } from '@/domain/types'
import { useSnapshot } from '../data/useHubData'
import { METRICS, athletesIn, attendanceOf, change, completionOf, earliest, groupOf, inactiveAt, INACTIVE_DAYS, liveCourses, measure, metricById, neverTrained, preferences, sessionsIn, weekly } from '../model/metrics'
import { inRange, rangeLabel, shortDay, weeksIn } from '../model/time'
import { show, type Group, type Measure, type Range, type Unit } from '../model/types'
import { BasisTag, Bars, Columns, DataTable, Empty, GroupPick, Lines, Note, Page, Panel, RangePick, Split, Tile, useFilters, type Column } from '../ui'

const TILES = ['activeShare', 'perWeek', 'returning', 'attendance', 'completion', 'assessed'] as const
/** A state to date, not a figure for the period: shown without a change. */
const STILL = new Set(['completion'])
const WEEKS = 12

const BUCKETS = [
  { id: 'none', label: 'No session', test: (x: number) => x === 0 },
  { id: 'under1', label: 'Under 1 a week', test: (x: number) => x > 0 && x < 1 },
  { id: '1to2', label: '1 to 2 a week', test: (x: number) => x >= 1 && x < 2 },
  { id: '2to3', label: '2 to 3 a week', test: (x: number) => x >= 2 && x < 3 },
  { id: '3plus', label: '3 or more a week', test: (x: number) => x >= 3 },
]

const TIERS = [['self', 'Self-reported'], ['observed', 'Observed'], ['coach', 'Coach verified'], ['video', 'Video verified']] as const

/** A share with what it is a share of, in a table cell: 64% and, smaller, 9 of 14. */
function Cell({ m, unit }: { m: Measure; unit: Unit }) {
  if (m.value === null) return <span className="text-ink-3" title={m.note}>–</span>
  return <span className="whitespace-nowrap">{show(m.value, unit)}{m.of !== undefined ? <span className="ml-1.5 text-[11px] text-ink-3">{m.n} of {m.of}</span> : unit !== 'count' ? <span className="ml-1.5 text-[11px] text-ink-3">n {m.n}</span> : null}</span>
}

interface CourseRow { id: string; name: string; group: Group; m: Record<string, Measure> }
const COMPARE = ['athletes', 'activeShare', 'perWeek', 'attendance', 'completion', 'returning', 'skills'] as const
const HEADS: Record<string, string> = { athletes: 'Athletes', activeShare: 'Active', perWeek: 'A week', attendance: 'Attendance', completion: 'Completion', returning: 'Return', skills: 'Skills' }

export default function Analytics() {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const first = useMemo(() => earliest(snap), [snap])
  const { preset, setPreset, group, setGroup, range, label } = useFilters(snap.now, first)
  const courses = useMemo(() => liveCourses(snap), [snap])
  const compare = preset !== 'all'
  const groupName = group === 'all' ? 'All athletes' : courses.find((c) => groupOf(c) === group)?.title ?? 'One course'

  const tiles = useMemo(() => TILES.map((id) => { const c = change(id, snap, range, group); return { def: metricById[id], measure: c.now, diff: STILL.has(id) || !compare ? undefined : c.diff } }), [snap, range, group, compare])

  // How often: each athlete's sessions a week over the period, counted by how many that is.
  const frequency = useMemo(() => {
    const per = new Map<string, number>()
    for (const l of sessionsIn(snap, group, range)) per.set(l.athleteId, (per.get(l.athleteId) ?? 0) + 1)
    const weeks = weeksIn(range), rates = athletesIn(snap, group).map((a) => (per.get(a.id) ?? 0) / weeks)
    return { rows: BUCKETS.map((b) => ({ id: b.id, label: b.label, value: rates.filter(b.test).length })), of: rates.length }
  }, [snap, range, group])

  const week = useMemo(() => {
    const series = (id: string, g: Group) => weekly(id, snap, WEEKS, g)
    const point = (w: { range: Range; measure: Measure }) => ({ label: shortDay(w.range.from), value: w.measure.value, tip: `${rangeLabel(w.range)}${w.measure.of !== undefined ? ` · ${w.measure.n} of ${w.measure.of}` : ''}` })
    const active = series('active', group)
    // With everyone chosen, the courses are drawn beside the whole: the same unit, so the same axis.
    const lines = [{ id: group, name: groupName, points: active.map((w) => w.measure.value) }, ...(group === 'all' && courses.length > 1 ? courses.slice(0, 3).map((c) => ({ id: c.id, name: c.title, points: series('active', groupOf(c)).map((w) => w.measure.value) })) : [])]
    return {
      labels: active.map((w) => shortDay(w.range.from)), lines,
      sessions: series('sessions', group).map(point), returning: series('returning', group).map(point), skills: series('skills', group).map(point),
    }
  }, [snap, group, groupName, courses])

  const perCourse = useMemo(() => courses.map((c) => {
    const g = groupOf(c), a = attendanceOf(snap, range, g), done = completionOf(snap, g)
    return { course: c, enrolled: athletesIn(snap, g).length, planned: a.planned, done: a.done, attendance: measure('attendance', snap, range, g), completion: measure('completion', snap, range, g), enrolments: done.ratios.length }
  }), [snap, range, courses])

  const assessments = useMemo(() => snap.assessments.filter((a) => inRange(a.createdAt, range)).map((a) => {
    const part = snap.participants.filter((p) => p.sessionId === a.id)
    return { id: a.id, title: a.title || a.groupName || 'Assessment', date: a.createdAt, joined: part.length, handedIn: part.filter((p) => p.submittedAt).length, sample: !!a.sample }
  }), [snap, range])

  const table: CourseRow[] = useMemo(() => {
    const row = (id: string, name: string, g: Group): CourseRow => ({ id, name, group: g, m: Object.fromEntries(COMPARE.map((k) => [k, measure(k, snap, range, g)])) })
    return [row('all', 'All athletes', 'all'), ...courses.map((c) => row(c.id, c.title, groupOf(c)))]
  }, [snap, range, courses])

  const progress = useMemo(() => {
    const ids = new Set(athletesIn(snap, group).map((a) => a.id)), mine = snap.evidence.filter((e) => ids.has(e.athleteId) && inRange(e.date, range))
    return {
      tiers: TIERS.map(([id, label]) => ({ id, label, count: mine.filter((e) => e.tier === id).length })),
      estimated: mine.filter((e) => e.tier === 'estimated').length,
      tiles: (['aura', 'results', 'verified'] as const).map((id) => ({ def: metricById[id], measure: measure(id, snap, range, group) })),
    }
  }, [snap, range, group])

  const stopped = useMemo(() => ({ away: inactiveAt(snap, group, snap.now), never: neverTrained(snap, group) }), [snap, group])
  const looks = useMemo(() => preferences(snap, group), [snap, group])

  const courseColumns: Column<(typeof perCourse)[number]>[] = [
    { id: 'course', head: 'Course', cell: (r) => <span className="block max-w-[220px] truncate">{r.course.title}{r.course.personal && <span className="text-ink-3"> · own pace</span>}</span>, sort: (r) => r.course.title },
    { id: 'enrolled', head: 'Enrolled', cell: (r) => r.enrolled, sort: (r) => r.enrolled, align: 'right' },
    { id: 'attendance', head: 'Attendance', cell: (r) => (r.course.personal ? <span className="whitespace-nowrap text-ink-3" title="A course of one’s own has no calendar">no calendar</span> : r.attendance.value === null ? <span className="text-ink-3" title={r.attendance.note}>–</span> : <span className="whitespace-nowrap">{show(r.attendance.value, 'percent')}<span className="ml-1.5 text-[11px] text-ink-3">{r.done} of {r.planned}</span></span>), sort: (r) => r.attendance.value, align: 'right' },
    { id: 'completion', head: 'Completion so far', cell: (r) => (r.completion.value === null ? <span className="text-ink-3" title={r.completion.note}>–</span> : <span className="whitespace-nowrap">{show(r.completion.value, 'percent')}<span className="ml-1.5 text-[11px] text-ink-3">n {r.enrolments}</span></span>), sort: (r) => r.completion.value, align: 'right' },
  ]

  const compareColumns: Column<CourseRow>[] = [
    { id: 'name', head: 'Group', cell: (r) => <span className="block max-w-[200px] truncate">{r.name}</span>, sort: (r) => r.name },
    ...COMPARE.map((k): Column<CourseRow> => ({ id: k, head: HEADS[k], cell: (r) => <Cell m={r.m[k]} unit={metricById[k].unit} />, sort: (r) => r.m[k].value, align: 'right' })),
  ]

  const awayColumns: Column<{ athlete: Athlete; last: string; daysAway: number }>[] = [
    { id: 'name', head: 'Athlete', cell: (r) => r.athlete.name, sort: (r) => r.athlete.name },
    { id: 'last', head: 'Last session', cell: (r) => shortDay(new Date(r.last)), sort: (r) => r.last, align: 'right' },
    { id: 'days', head: 'Days away', cell: (r) => r.daysAway, sort: (r) => r.daysAway, align: 'right' },
  ]

  return (
    <Page
      eyebrow="Analytics"
      title="How people use Aurathletics"
      lead={<>Activity shows what people did in the app. It does not show why, and it does not show how motivated they are. <span data-period className="text-ink-3">{label} · {groupName}</span></>}
      actions={<><RangePick value={preset} onChange={setPreset} /><GroupPick value={group} onChange={setGroup} courses={courses} /></>}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" data-tiles="analytics">
        {tiles.map((t) => <Tile key={t.def.id} def={t.def} measure={t.measure} diff={t.diff} />)}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="frequency" title="Training frequency" right={`${frequency.of} athletes`} how="For each athlete: sessions finished in the period, divided by the weeks in the period. The bars count the athletes at each rate. Training that was not recorded in the app is not seen.">
          {frequency.of ? <Bars name="Athletes by sessions a week" rows={frequency.rows} max={frequency.of} /> : <Empty title="No athletes in this group" />}
        </Panel>
        <Panel id="weekly" title="Weekly activity" right={`Last ${WEEKS} weeks`} how={metricById.sessions.how}>
          <Columns name="Sessions finished a week" points={week.sessions} partial />
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="engagement" title="Engagement over time" right={`Last ${WEEKS} weeks`} how={`Athletes who finished at least one session in each week. ${group === 'all' && courses.length > 1 ? 'The lines are everyone, and each course on its own. ' : ''}The last week is still running.`}>
          <Lines name="Active athletes a week" series={week.lines} labels={week.labels} />
        </Panel>
        <Panel id="return" title="Return rate, week on week" right={`Last ${WEEKS} weeks`} how="For each week: of the athletes who finished a session the week before, the share who finished one in this week too. A week with nobody the week before has no value.">
          <Columns name="Return rate a week" points={week.returning} unit="percent" partial />
        </Panel>
      </div>

      <Panel id="courses" title="Course attendance and completion" right={label} how={<>{metricById.attendance.how}<br /><br />{metricById.completion.how}</>}>
        {perCourse.length ? (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <DataTable rows={perCourse} columns={courseColumns} rowKey={(r) => r.course.id} onRow={(r) => setGroup(groupOf(r.course))} />
            <div>
              <div className="mb-2 text-[12px] text-ink-3">Completion so far, by course</div>
              <Bars name="Course completion so far" unit="percent" rows={perCourse.map((r) => ({ id: r.course.id, label: r.course.title, value: r.completion.value, n: r.enrolments, note: r.completion.note }))} />
            </div>
          </div>
        ) : <Empty title="No course yet">A course appears here once it is active.</Empty>}
      </Panel>

      <Panel id="assessments" title="Assessment completion" right={label} how={metricById.assessed.how}>
        {assessments.length ? (
          <DataTable
            rows={assessments} rowKey={(r) => r.id}
            columns={[
              { id: 'title', head: 'Assessment', cell: (r) => <span className="block max-w-[260px] truncate">{r.title}</span>, sort: (r) => r.title },
              { id: 'date', head: 'Made', cell: (r) => shortDay(new Date(r.date)), sort: (r) => r.date, align: 'right', hideOnPhone: true },
              { id: 'joined', head: 'Joined', cell: (r) => r.joined, sort: (r) => r.joined, align: 'right' },
              { id: 'handed', head: 'Handed in', cell: (r) => (r.joined ? <span className="whitespace-nowrap">{Math.round((100 * r.handedIn) / r.joined)}%<span className="ml-1.5 text-[11px] text-ink-3">{r.handedIn} of {r.joined}</span></span> : <span className="text-ink-3">–</span>), sort: (r) => (r.joined ? r.handedIn / r.joined : null), align: 'right' },
            ]}
          />
        ) : <p className="text-[12.5px] text-ink-3">No assessment was made in this period.</p>}
      </Panel>

      <Panel id="compare" title="Differences between courses" right={label} how="The same measurements for everyone and for each course that is not a draft. A course’s group is everyone enrolled in it, and their sessions count whether they were in the course or on their own. Touch a column to sort.">
        <DataTable rows={table} columns={compareColumns} rowKey={(r) => r.id} />
        <p className="mt-3 text-[12px] text-ink-3" data-chance>Small groups differ by chance. A difference between two courses of a few athletes says little; the small figures show how many each share rests on.</p>
      </Panel>

      <Panel id="progress" title="Progression" right={label}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {progress.tiles.map((t) => <Tile key={t.def.id} def={t.def} measure={t.measure} />)}
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div data-sub="skills-week">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">Skills reached a week <BasisTag basis="self" /></div>
            <Columns name="Skills reached a week" points={week.skills} height={150} partial />
            <p className="mt-1 text-[11.5px] text-ink-3">{metricById.skills.how}</p>
          </div>
          <div data-sub="tiers">
            <div className="mb-2 text-[12.5px] text-ink-2">Results recorded, by how they are known</div>
            <Split name="Results by how they are known" parts={progress.tiers} />
            <p className="mt-2 text-[11.5px] text-ink-3">Self-reported results and results a coach saw are counted apart, here and in every rating.{progress.estimated > 0 ? ` ${progress.estimated} estimate${progress.estimated === 1 ? '' : 's'} from the welcome questions in this period: not results, and not counted.` : ''}</p>
          </div>
        </div>
      </Panel>

      <Panel id="stopped" title="Stopped training" right={`${stopped.away.length} of ${athletesIn(snap, group).length}`} how={`Athletes who have finished a session before and none in the last ${INACTIVE_DAYS} days, as of today. It says they stopped recording in the app. It does not say why.`}>
        {stopped.away.length ? <DataTable rows={stopped.away} columns={awayColumns} rowKey={(r) => r.athlete.id} onRow={(r) => navigate(`/hub/athletes/${r.athlete.id}`)} initial={{ id: 'days', dir: -1 }} /> : <p className="text-[12.5px] text-ink-3">Nobody who trained before has been away for {INACTIVE_DAYS} days.</p>}
        {stopped.never.length > 0 && (
          <div className="mt-4" data-sub="never">
            <div className="mb-1.5 text-[12.5px] text-ink-2">Not started: {stopped.never.length} with no finished session at all</div>
            <div className="flex flex-wrap gap-1.5">{stopped.never.map((a) => <button key={a.id} onClick={() => navigate(`/hub/athletes/${a.id}`)} data-never={a.id} className="pressable rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 hover:text-ink">{a.name}</button>)}</div>
          </div>
        )}
      </Panel>

      <Panel id="looks" title="Theme and universe preferences" right={<BasisTag basis="self" />} how="The look each athlete chose in Personalize, counted. Someone who never chose has the look the app starts with and is not counted. It does not follow the period.">
        {looks.chosen ? (
          <>
            <p className="mb-4 text-[12.5px] text-ink-3" data-chosen>{looks.chosen} of {looks.of} athletes chose a look. A choice is the athlete’s own word: it says what they picked, not why.</p>
            <div className="grid gap-6 lg:grid-cols-3">
              {([['Theme', looks.themes], ['Universe', looks.universes], ['Character', looks.characters]] as const).map(([name, parts]) => (
                <div key={name}><div className="mb-2 text-[12.5px] text-ink-2">{name}</div><Split name={`${name} chosen`} parts={parts.map((x) => ({ ...x, label: x.label.replace(/ (Mode|character)$/, '') }))} /></div>
              ))}
            </div>
          </>
        ) : <p className="text-[12.5px] text-ink-3" data-chosen>None of the {looks.of} athletes in this group has chosen a look yet.</p>}
      </Panel>

      <Panel id="definitions" title="Definitions" right={`${METRICS.length} measurements`}>
        <Note>A figure that cannot be worked out is shown as –, with the reason. Nothing here is estimated or filled in.</Note>
        <dl className="mt-3 grid gap-x-8 lg:grid-cols-2">
          {METRICS.map((m) => (
            <div key={m.id} data-def={m.id} className="border-t border-line/60 py-2.5">
              <dt className="flex flex-wrap items-center gap-2 text-[13px] font-medium">{m.name}<BasisTag basis={m.basis} /></dt>
              <dd className="mt-1 text-[12px] leading-relaxed text-ink-2">{m.how}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </Page>
  )
}
