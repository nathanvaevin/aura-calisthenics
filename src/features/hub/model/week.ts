/**
 * The weekly management overview (the sixth brief, §6): one week, read off the data and the hub's own records, in
 * the eight questions the owner asks of a week. It reports; the two things only the owner can say (what was learned,
 * what to focus on next) are his to write, and are kept as that week's review.
 */
import type { Measure, MetricDef, Range, Snapshot } from './types'
import { DAY, dayKey, inRange, weekOf } from './time'
import { INACTIVE_DAYS, change, inactiveAt, metricById, neverTrained } from './metrics'
import { KINDS, byPriority, isOpen, live, ofKind, type ExperimentData, type HubEvent, type HubItem, type WeekData } from './items'
import type { Resp } from './insights'

export interface Moved { def: MetricDef; now: Measure; was: Measure; diff: number | null }
export interface Attention { id: string; text: string; detail?: string; to?: string }

export interface WeekView {
  range: Range
  /** The week is still running: its numbers are not final. */
  running: boolean
  /** The Monday, `2026-12-07`: the week's key. */
  key: string
  numbers: Moved[]
  improved: Moved[]
  attention: Attention[]
  research: { started: number; finished: number }
  /** What the hub's records say was learned: insights noted, experiments concluded. */
  learned: { item: HubItem; text: string }[]
  /** Projects and campaigns something happened to in the week, with what happened. */
  progress: { item: HubItem; events: HubEvent[]; tasksDone: number }[]
  /** Projects that are open and had nothing happen to them. */
  quiet: HubItem[]
  decisions: HubItem[]
  /** Open tasks, most urgent first: what next week could start with. */
  next: HubItem[]
  /** The owner's own words for the week, if written. */
  review: HubItem | undefined
}

const SHOWN = ['active', 'sessions', 'perWeek', 'new', 'attendance', 'returning', 'results', 'skills'] as const

export function weekView(snap: Snapshot, day: Date, hub: { items: HubItem[]; events: HubEvent[] }, responses: Resp[]): WeekView {
  const range = weekOf(day), key = dayKey(range.from), running = snap.now < range.to
  const end = running ? snap.now : range.to
  const numbers = SHOWN.map((id) => ({ def: metricById[id], ...change(id, snap, range) }))
  const improved = numbers.filter((m) => m.diff !== null && m.def.upGood !== null && Math.abs(m.diff) >= 0.05 && m.diff > 0 === m.def.upGood)

  const attention: Attention[] = []
  // Athletes who crossed the two-week mark during this week.
  const crossed = inactiveAt(snap, 'all', end).filter((s) => s.daysAway < INACTIVE_DAYS + 7)
  if (crossed.length) attention.push({ id: 'stopped', text: `${crossed.length} ${crossed.length === 1 ? 'athlete has' : 'athletes have'} now been away for two weeks`, detail: crossed.slice(0, 6).map((s) => s.athlete.name).join(', ') + (crossed.length > 6 ? ` and ${crossed.length - 6} more` : ''), to: '/hub/athletes?state=stopped' })
  const waiting = neverTrained(snap, 'all').filter((a) => { const days = (end.getTime() - new Date(a.joinedAt).getTime()) / DAY; return days >= 7 && days < 28 })
  if (waiting.length) attention.push({ id: 'never', text: `${waiting.length} joined in the last four weeks and ${waiting.length === 1 ? 'has' : 'have'} not started`, detail: waiting.slice(0, 6).map((a) => a.name).join(', '), to: '/hub/athletes?state=not-started' })
  for (const m of numbers) if (m.diff !== null && m.def.upGood !== null && m.diff > 0 !== m.def.upGood && m.was.value && Math.abs(m.diff) / Math.abs(m.was.value) >= 0.2 && !running) attention.push({ id: `fell:${m.def.id}`, text: `${m.def.name} is down against the week before`, detail: m.def.how, to: `/hub/analytics#${m.def.id}` })
  const items = live(hub.items), today = dayKey(snap.now)
  const late = items.filter((i) => (i.kind === 'task' || i.kind === 'milestone') && isOpen(i) && i.due && i.due < today)
  if (late.length) attention.push({ id: 'late', text: `${late.length} ${late.length === 1 ? 'task or milestone is' : 'tasks or milestones are'} past the day you set`, detail: late.slice(0, 4).map((i) => i.title).join(', '), to: `/hub/item/${late[0].parentId ?? late[0].id}` })

  const inWeek = hub.events.filter((e) => inRange(e.at, range))
  const byId = new Map(items.map((i) => [i.id, i]))
  const rows = responses.filter((r) => r.source !== 'test')
  const learned = [
    ...ofKind(items, 'insight').filter((i) => inRange(i.createdAt, range)).map((item) => ({ item, text: item.title })),
    ...ofKind(items, 'experiment').filter((e) => inWeek.some((ev) => ev.itemId === e.id && /Conclusion:/.test(ev.text))).map((item) => ({ item, text: `${item.title}: ${(item.data as ExperimentData).learned || inWeek.find((ev) => ev.itemId === item.id && /Conclusion:/.test(ev.text))?.text || ''}` })),
  ]
  // What happened to a project or campaign is what happened to it or to something that belongs to it.
  const home = (e: HubEvent) => { const i = byId.get(e.itemId); if (!i) return undefined; const top = i.parentId ? byId.get(i.parentId) : i; return top && (top.kind === 'project' || top.kind === 'campaign') ? top : undefined }
  const grouped = new Map<string, { item: HubItem; events: HubEvent[]; tasksDone: number }>()
  for (const e of inWeek) {
    const top = home(e)
    if (!top) continue
    const g = grouped.get(top.id) ?? { item: top, events: [], tasksDone: 0 }
    if (e.type !== 'linked') g.events.push(e)
    if (e.itemId !== top.id && /→ Done/.test(e.text)) g.tasksDone++
    grouped.set(top.id, g)
  }
  const progress = [...grouped.values()].filter((g) => g.events.length).sort((a, b) => byPriority(a.item, b.item))
  const quiet = ofKind(items, 'project').filter((p) => isOpen(p) && !['idea'].includes(p.status) && !grouped.has(p.id)).sort(byPriority)

  return {
    range, running, key, numbers, improved, attention,
    research: { started: rows.filter((r) => inRange(r.started_at, range)).length, finished: rows.filter((r) => r.status === 'completed' && inRange((r as Resp & { submitted_at?: string | null }).submitted_at ?? null, range)).length },
    learned, progress, quiet,
    decisions: ofKind(items, 'decision').filter(isOpen).sort(byPriority),
    next: ofKind(items, 'task').filter(isOpen).sort(byPriority).slice(0, 5),
    review: ofKind(items, 'week').find((w) => (w.data as WeekData).week === key),
  }
}

/** The week as plain text, to paste into a note or a message. */
export function weekText(v: WeekView, label: string, show: (value: number | null, unit: MetricDef['unit'], signed?: boolean) => string): string {
  const d = (v.review?.data ?? {}) as WeekData
  const lines = [`Aurathletics, week of ${label}${v.running ? ' (still running)' : ''}`, '', 'What happened']
  for (const m of v.numbers) lines.push(`- ${m.def.name}: ${show(m.now.value, m.def.unit)}${m.diff !== null ? ` (${show(m.diff, m.def.unit === 'percent' ? 'points' : m.def.unit, true)} against the week before)` : ''}`)
  lines.push(`- Research: ${v.research.started} started, ${v.research.finished} finished`)
  if (v.attention.length) { lines.push('', 'Needs attention'); for (const a of v.attention) lines.push(`- ${a.text}${a.detail ? `: ${a.detail}` : ''}`) }
  if (v.learned.length || d.learned) { lines.push('', 'What we learned'); if (d.learned) lines.push(d.learned); for (const l of v.learned) lines.push(`- ${l.text}`) }
  if (v.progress.length) { lines.push('', 'Projects'); for (const p of v.progress) lines.push(`- ${p.item.title} (${KINDS[p.item.kind].statuses.find((s) => s.id === p.item.status)?.label}): ${p.events.length} ${p.events.length === 1 ? 'change' : 'changes'}${p.tasksDone ? `, ${p.tasksDone} tasks done` : ''}`) }
  if (v.decisions.length) { lines.push('', 'Waiting for a decision'); for (const i of v.decisions) lines.push(`- ${i.title}`) }
  if (d.focus) lines.push('', 'Focus next week', d.focus)
  return lines.join('\n')
}
