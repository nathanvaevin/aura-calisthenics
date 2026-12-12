/**
 * The hub's athletes (the fifth brief, §3): everyone the owner coaches, to search, filter and sort, and to open. It
 * reads; nothing here changes an athlete's training or results.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Search } from 'lucide-react'
import { StatusTag } from '@/ui/primitives'
import { cx, initials } from '@/lib/format'
import { useSnapshot } from '../data/useHubData'
import { athletesIn, liveCourses } from '../model/metrics'
import { STATE_LABEL, athleteRows, type AthleteRow, type AthleteState } from '../model/athlete'
import { show, type Group } from '../model/types'
import { shortDay } from '../model/time'
import { DataTable, Empty, GroupPick, How, Page, Panel, Pill, Select, type Column } from '../ui'

export function StatePill({ state }: { state: AthleteState }) {
  return <span data-state={state}><Pill tone={state === 'active' ? 'good' : state === 'stopped' ? 'warn' : 'quiet'}>{STATE_LABEL[state]}</Pill></span>
}

/** When someone last finished a session, in words. */
export const lastWords = (r: Pick<AthleteRow, 'last' | 'daysAway'>) => (r.last === null || r.daysAway === null ? 'Never' : r.daysAway === 0 ? 'Today' : r.daysAway === 1 ? 'Yesterday' : r.daysAway < 14 ? `${r.daysAway} days ago` : shortDay(new Date(r.last)))

type StateFilter = 'all' | AthleteState

export default function Athletes() {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group>('all')
  const [state, setState] = useState<StateFilter>('all')

  const all = useMemo(() => athleteRows(snap), [snap])
  const rows = useMemo(() => {
    const ids = new Set(athletesIn(snap, group).map((a) => a.id)), words = q.trim().toLowerCase()
    return all.filter((r) => ids.has(r.athlete.id) && (state === 'all' || r.state === state) && (!words || r.athlete.name.toLowerCase().includes(words) || r.athlete.handle.toLowerCase().includes(words)))
  }, [all, snap, group, state, q])

  const columns: Column<AthleteRow>[] = [
    {
      id: 'name', head: 'Athlete', sort: (r) => r.athlete.name.toLowerCase(),
      cell: (r) => (
        <span className="flex min-w-0 items-center gap-2.5" data-athlete-row={r.athlete.id}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-3 text-[11px] text-ink-2">{initials(r.athlete.name)}</span>
          <span className="min-w-0">
            <span className="block max-w-[150px] truncate font-medium sm:max-w-[200px]" data-athlete-name>{r.athlete.name}</span>
            <span className="mt-0.5 block"><StatePill state={r.state} /></span>
          </span>
        </span>
      ),
    },
    { id: 'courses', head: 'Courses', hideOnPhone: true, sort: (r) => (r.courses.length ? r.courses.map((c) => c.title).join(', ').toLowerCase() : null), cell: (r) => (r.courses.length ? <span className="block max-w-[220px] truncate text-ink-2" title={r.courses.map((c) => `${c.title} (${c.status})`).join(', ')}>{r.courses.map((c) => c.title).join(', ')}</span> : <span className="text-ink-3">None</span>) },
    { id: 'last', head: 'Last session', sort: (r) => (r.last ? -new Date(r.last).getTime() : null), cell: (r) => <span className={cx(r.last ? 'text-ink-2' : 'text-ink-3')} data-last>{lastWords(r)}</span> },
    { id: 's28', head: '4 weeks', align: 'right', sort: (r) => (r.last ? r.sessions28 : null), cell: (r) => <span data-s28>{r.last ? r.sessions28 : '–'}</span> },
    { id: 'week', head: 'A week', align: 'right', hideOnPhone: true, sort: (r) => r.perWeek, cell: (r) => show(r.perWeek, 'perWeek') },
    { id: 'aura', head: 'Aura', align: 'right', hideOnPhone: true, sort: (r) => r.aura, cell: (r) => (r.aura === null ? <span className="text-ink-3">–</span> : <span className="inline-flex items-center justify-end gap-2"><StatusTag status={r.auraStatus} /><span data-aura>{Math.round(r.aura)}</span></span>) },
    { id: 'skills', head: 'Skills', align: 'right', hideOnPhone: true, sort: (r) => r.skills, cell: (r) => r.skills },
    { id: 'look', head: 'Look', hideOnPhone: true, sort: (r) => r.theme?.name.toLowerCase() ?? null, cell: (r) => (r.theme ? <span className="text-ink-2">{r.theme.name}</span> : <span className="text-ink-3">Not chosen</span>) },
  ]

  return (
    <Page eyebrow="Athletes" title="Who you coach" lead="Everyone in your courses and assessments. Touch a column to sort, a row to open the athlete.">
      <Panel
        id="athletes"
        title={<span data-count>{rows.length} of {all.length}</span>}
        how="The athletes this device holds for you: everyone enrolled in your courses or taking part in your assessments. “Active” is a session finished in the app in the last 14 days; “Stopped” is someone who trained before and has not since; “Not started” is no finished session at all. It says what was recorded, not why. Aura here leaves out estimates, and its tag says what it rests on."
      >
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative block">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
            <input data-input="search" aria-label="Search by name" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="h-9 w-full rounded-[9px] border border-line bg-surface-2 pr-3 pl-8 text-[13px] text-ink outline-none focus:border-line-strong" />
          </label>
          <GroupPick value={group} onChange={setGroup} courses={liveCourses(snap)} />
          <Select<StateFilter> id="state" label="State" value={state} onChange={setState} options={[{ value: 'all', label: 'Every state' }, { value: 'active', label: 'Active' }, { value: 'stopped', label: 'Stopped' }, { value: 'not started', label: 'Not started' }]} />
        </div>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.athlete.id} onRow={(r) => navigate(`/hub/athletes/${r.athlete.id}`)} initial={{ id: 'name', dir: 1 }}
          empty={<Empty title={all.length ? 'Nobody matches' : 'No athletes yet'}>{all.length ? 'Change the search or the filters.' : 'Athletes appear here once they join one of your courses or assessments.'}</Empty>} />
        <p className="mt-3 flex items-center gap-1 text-[11.5px] text-ink-3">A coach reads here. Nothing on these pages changes an athlete’s training or results.<How>Only the athlete writes their own training and results. Where someone trains is theirs and is not shown here.</How></p>
      </Panel>
    </Page>
  )
}
