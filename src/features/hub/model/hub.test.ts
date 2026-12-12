import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Athlete, WorkoutLog } from '@/domain/types'
import { historyOf, useHub } from '../data/hubStore'
import { itemFromRow, itemToRow } from '../data/hubCloud'
import { buildBrief, parseAnswer } from './ai'
import { baselineOf, compare, dueOf, resultOf, take } from './experiments'
import { QUESTIONS, findings, type Resp } from './insights'
import { KINDS, childrenOf, isOpen, linkedTo, live, ofKind, progressOf, type ExperimentData, type HubItem } from './items'
import { METRICS } from './metrics'
import { refHref } from './refs'
import { DAY, dayKey, weekStart } from './time'
import type { Range, Snapshot } from './types'
import { weekText, weekView } from './week'
import { show } from './types'

const NOW = new Date(2026, 11, 16, 12)
const ago = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString()
const athlete = (id: string, name: string, joined = 60): Athlete => ({ id, name, handle: name.toLowerCase(), bio: '', roles: ['athlete'], goals: [], joinedAt: ago(joined), weeklyTarget: 3, equipment: [] })
const log = (id: string, athleteId: string, days: number): WorkoutLog => ({ id, athleteId, title: id, source: { type: 'library', workoutId: 'w' }, startedAt: ago(days), finishedAt: ago(days), entries: [] })

/** Ana trains; Ben trained and stopped 20 days ago; Cy joined and never started. */
const SNAP: Snapshot = {
  now: NOW, sample: false, meId: 'me',
  athletes: [athlete('a1', 'Ana Example'), athlete('a2', 'Ben Example'), athlete('a3', 'Cy Example', 10)],
  logs: [log('l1', 'a1', 1), log('l2', 'a1', 9), log('l3', 'a1', 30), log('l4', 'a2', 20), log('l5', 'a2', 33)],
  evidence: [], courses: [], enrollments: [], assessments: [], participants: [], feedback: [],
}
const R28: Range = { from: new Date(NOW.getTime() - 28 * DAY), to: new Date(NOW.getTime() + 1) }
const resp = (id: string, more: Partial<Resp> = {}): Resp => ({ id, status: 'completed', source: null, step: 21, steps: 21, picked: [], ranking: [], rejected: [], answers: {}, started_at: ago(2), ...more })
const RESPONSES: Resp[] = [
  resp('r1', { picked: ['flow', 'circle'], ranking: ['flow', 'circle'], answers: { hard: { choices: ['time', 'energy'] }, start: { text: 'A friend took me along.' } } }),
  resp('r2', { picked: ['flow'], ranking: ['flow'], rejected: ['arena'], answers: { hard: { choices: ['time'] } } }),
  resp('r3', { status: 'started', step: 4, answers: { hard: { choices: ['plan'] } } }),
  resp('t1', { source: 'test', picked: ['arena'], ranking: ['arena'] }),
]

beforeEach(() => useHub.setState({ scope: null, items: [], links: [], events: [], dirty: [] }))

describe('the hub’s own records', () => {
  it('keeps a history of what happens to an item', () => {
    const hub = useHub.getState()
    hub.open('test')
    const id = hub.create('project', { title: 'A reminder' })
    hub.update(id, { status: 'planned' })
    hub.update(id, { title: 'A reminder before each session' })
    hub.note(id, 'Talked it through with two athletes.')
    const s = useHub.getState(), h = historyOf(s.events, id)
    expect(h.map((e) => e.type)).toEqual(['created', 'status', 'note'])
    expect(h[1].text).toBe('Idea → Planned')
    expect(s.items[0].status).toBe('planned')
    expect(s.dirty).toContain(`item:${id}`)
  })

  it('a project’s statuses are the improvement workflow, in order', () => {
    expect(KINDS.project.statuses.map((s) => s.id)).toEqual(['idea', 'planned', 'building', 'testing', 'released', 'measuring', 'kept', 'improved', 'reversed', 'dropped'])
    expect(isOpen({ kind: 'project', status: 'measuring' })).toBe(true)
    expect(isOpen({ kind: 'project', status: 'kept' })).toBe(false)
  })

  it('what belongs to an item goes with it, and nothing is erased', () => {
    const hub = useHub.getState()
    hub.open('test')
    const p = hub.create('project', { title: 'P' }), t1 = hub.create('task', { title: 'one', parentId: p }), t2 = hub.create('task', { title: 'two', parentId: p })
    hub.update(t1, { status: 'done' })
    expect(progressOf(useHub.getState().items, p)).toEqual({ done: 1, total: 2 })
    expect(childrenOf(useHub.getState().items, p, 'task').map((t) => t.id)).toEqual([t1, t2])
    hub.remove(p)
    const s = useHub.getState()
    expect(live(s.items)).toHaveLength(0)
    expect(s.items).toHaveLength(3)
    expect(s.items.every((i) => i.deletedAt)).toBe(true)
  })

  it('links two items once, whichever way round', () => {
    const hub = useHub.getState()
    hub.open('test')
    const a = hub.create('insight', { title: 'A' }), b = hub.create('project', { title: 'B' })
    hub.link(a, b); hub.link(b, a); hub.link(a, a)
    const s = useHub.getState()
    expect(s.links).toHaveLength(1)
    expect(linkedTo(s.items, s.links, b).map((l) => [l.item.id, l.dir])).toEqual([[a, 'from']])
    hub.unlink(s.links[0].id)
    expect(useHub.getState().links).toHaveLength(0)
    expect(useHub.getState().dirty).toContain(`gone:link:${s.links[0].id}`)
  })

  it('merging with the server: the newer wins, and a change not yet sent is kept', () => {
    const hub = useHub.getState()
    hub.open('test')
    const a = hub.create('project', { title: 'mine' }), b = hub.create('project', { title: 'old here' })
    const mine = useHub.getState().items
    hub.sent([`item:${b}`])
    const later = new Date(Date.now() + 60000).toISOString(), earlier = new Date(Date.now() - 60000).toISOString()
    hub.merge({
      items: [{ ...mine[0], title: 'older on the server', updatedAt: earlier }, { ...mine[1], title: 'newer on the server', updatedAt: later }, { ...mine[0], id: 'c', title: 'from another device' }],
      links: [{ id: 'l1', fromId: a, toId: b, rel: 'related', createdAt: earlier }],
      events: [{ id: 'e-server', itemId: a, at: earlier, type: 'note', text: 'from another device' }],
    })
    const s = useHub.getState(), title = (id: string) => s.items.find((i) => i.id === id)?.title
    expect(title(a)).toBe('mine')
    expect(title(b)).toBe('newer on the server')
    expect(title('c')).toBe('from another device')
    expect(s.links.map((l) => l.id)).toEqual(['l1'])
    expect(s.events.some((e) => e.id === 'e-server')).toBe(true)
    // A link removed here and not yet sent stays removed when the server still has it.
    hub.unlink('l1')
    hub.merge({ items: [], links: [{ id: 'l1', fromId: a, toId: b, rel: 'related', createdAt: earlier }], events: [] })
    expect(useHub.getState().links).toHaveLength(0)
  })

  it('an item survives the way to the server and back', () => {
    const item: HubItem = { id: 'i', kind: 'experiment', title: 'T', body: 'B', status: 'running', priority: 2, parentId: null, due: '2026-12-20', data: { metric: 'active' }, createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-02T10:00:00.000Z', deletedAt: null }
    expect(itemFromRow(itemToRow(item, 'owner'))).toEqual(item)
  })
})

describe('experiments', () => {
  const d: ExperimentData = { metric: 'active', target: 'all', days: 14 }
  it('takes the same measurement before and after', () => {
    const b = baselineOf(SNAP, d)
    expect(b.measure.value).toBe(1) // Ana only: Ben's last session was 20 days ago
    expect(new Date(b.to).getTime() - new Date(b.from).getTime()).toBe(14 * DAY)
    const started = { ...d, baseline: take(SNAP, 'active', 'all', 14, new Date(NOW.getTime() - 14 * DAY)), startedAt: ago(14) }
    expect(started.baseline.measure.value).toBe(1) // Ben, 20 days ago
    expect(dueOf(started, NOW)?.daysLeft).toBe(0)
    const r = resultOf(SNAP, started)!
    expect(r.measure.value).toBe(1)
  })
  it('says what moved, and never that the change caused it', () => {
    const before = take(SNAP, 'sessions', 'all', 14, new Date(NOW.getTime() - 14 * DAY)), after = take(SNAP, 'sessions', 'all', 14, NOW)
    const c = compare({ metric: 'sessions', days: 14, baseline: before, result: after }, NOW)!
    expect(before.measure.value).toBe(1)
    expect(after.measure.value).toBe(2)
    expect(c.says).toBe('Sessions finished went up by 1.')
    expect(c.cautions[0]).toMatch(/does not show the change caused it/)
    expect(c.cautions.some((x) => /few/.test(x))).toBe(true)
    expect(JSON.stringify(c)).not.toMatch(/because of|caused by|thanks to|proves/i)
  })
  it('warns when the period after is shorter than the one before', () => {
    const before = take(SNAP, 'sessions', 'all', 28, new Date(NOW.getTime() - 7 * DAY))
    const c = compare({ metric: 'sessions', days: 28, baseline: before, startedAt: ago(7), result: resultOf(SNAP, { metric: 'sessions', days: 28, startedAt: ago(7) }) }, NOW)!
    expect(c.cautions.some((x) => /not the same length/.test(x))).toBe(true)
  })
  it('with no reading there is nothing to compare', () => expect(compare({ metric: 'active' }, NOW)).toBeNull())
})

describe('what the hub notices', () => {
  const found = findings(SNAP, R28, RESPONSES, [])
  const one = (key: string) => found.find((f) => f.key.startsWith(key))
  it('answers each of the seven questions or says it cannot', () => {
    for (const [id] of QUESTIONS.filter(([q]) => !['engagement', 'used', 'struggle'].includes(q))) expect(found.some((f) => f.question === id), id).toBe(true)
  })
  it('names who stopped, as a measured fact, with each of them as evidence', () => {
    const f = one('stopped:list')!
    expect(f.basis).toBe('measured')
    expect(f.title).toMatch(/^1 of 3 athletes/)
    expect(f.refs).toEqual([expect.objectContaining({ type: 'athlete', id: 'a2', value: 'last session 20 days ago' })])
    expect(one('stopped:never')!.refs.map((r) => r.id)).toEqual(['a3'])
  })
  it('reads the research without the owner’s test runs', () => {
    const f = one('worlds:picked')!
    expect(f.basis).toBe('research')
    expect(f.title).toMatch(/^The Flow was chosen most: by 2 of 2 participants/)
    expect(JSON.stringify(f)).not.toMatch(/Arena.*chosen by 1/)
    expect(one('worlds:rejected')!.title).toMatch(/The Arena/)
    expect(one('struggle:hard')!.title).toMatch(/Time \(2 of 3\)/)
  })
  it('claims nothing about retention without a measured experiment', () => {
    expect(one('retention:none')!.title).toMatch(/Nothing can be said yet/)
    const exp: HubItem = { id: 'x', kind: 'experiment', title: 'Reminder', body: '', status: 'measured', priority: 0, parentId: null, due: null, createdAt: ago(20), updatedAt: ago(1), deletedAt: null, data: { metric: 'sessions', days: 14, baseline: take(SNAP, 'sessions', 'all', 14, new Date(NOW.getTime() - 14 * DAY)), result: take(SNAP, 'sessions', 'all', 14, NOW) } }
    const withExp = findings(SNAP, R28, RESPONSES, [exp]).find((f) => f.key.startsWith('retention:x'))!
    expect(withExp.basis).toBe('pattern')
    expect(withExp.detail).toMatch(/does not show the change caused it/)
  })
  it('a rule reports or recommends; it never explains', () => {
    expect(found.every((f) => f.basis !== 'hypothesis')).toBe(true)
    expect(found.every((f) => f.how.length > 15)).toBe(true)
    for (const f of found.filter((x) => x.basis === 'action')) expect(f.refs.length, f.key).toBeGreaterThan(0)
    expect(one('next:ask-stopped')!.refs[0]).toMatchObject({ type: 'athlete', id: 'a2' })
  })
  it('every reference opens something', () => {
    for (const f of found) for (const r of f.refs) expect(refHref(r), `${f.key} ${r.type}`).toMatch(/^\/hub\//)
  })
})

describe('AI as an assistant', () => {
  const found = findings(SNAP, R28, RESPONSES, [])
  it('the brief holds counts and no person', () => {
    const b = buildBrief(SNAP, R28, RESPONSES, found, { written: false })
    expect(b.text).not.toMatch(/Ana|Ben|Cy Example|@/)
    expect(b.text).not.toMatch(/A friend took me along/)
    expect(b.text).toMatch(/"written_answers": "not included"/)
    expect(b.sources['metric:active']).toMatchObject({ type: 'metric', id: 'active' })
    expect(b.sources['world:flow'].label).toBe('The Flow')
  })
  it('what participants wrote goes in only when the owner chooses', () => {
    const b = buildBrief(SNAP, R28, RESPONSES, found, { written: true })
    expect(b.text).toMatch(/A friend took me along/)
    expect(b.sources.R1).toMatchObject({ type: 'response', id: 'r1' })
    expect(b.text).not.toMatch(/Ana|Ben/)
  })
  it('keeps only ideas that name a source from the brief', () => {
    const b = buildBrief(SNAP, R28, RESPONSES, found, { written: false })
    const answer = 'Here you go:\n```json\n' + JSON.stringify({ hypotheses: [
      { title: 'Time is the main barrier', reasoning: 'Two of three name it.', sources: ['question:hard', 'metric:inactive'], test: 'Offer a 20-minute session.', suggested_task: 'Write a short session' },
      { title: 'People are unmotivated', reasoning: 'They train less.', sources: [] },
      { title: 'A made-up source', reasoning: 'x', sources: ['metric:mood'] },
    ] }) + '\n```'
    const r = parseAnswer(answer, b.sources)
    expect(r.error).toBeNull()
    expect(r.drafts).toHaveLength(1)
    expect(r.drafts[0].refs.map((x) => x.type)).toEqual(['question', 'metric'])
    expect(r.drafts[0].task).toBe('Write a short session')
    expect(r.refused.map((x) => x.why)).toEqual(['It names no source.', 'It names sources that are not in the brief (metric:mood).'])
  })
  it('says so when the answer cannot be read', () => {
    expect(parseAnswer('I think you should…', {}).error).toMatch(/No JSON/)
    expect(parseAnswer('{"ideas":[]}', {}).error).toMatch(/hypotheses/)
  })
})

describe('the weekly overview', () => {
  it('reads one week off the data and the hub’s records', () => {
    const hub = useHub.getState()
    hub.open('test')
    const p = hub.create('project', { title: 'Reminder', status: 'building' })
    const t = hub.create('task', { title: 'Write it', parentId: p })
    hub.update(t, { status: 'done' })
    hub.create('task', { title: 'Overdue', parentId: p, due: '2026-12-01' })
    hub.create('decision', { title: 'Evening or morning?', parentId: p })
    const key = dayKey(weekStart(new Date()))
    hub.create('week', { title: 'w', data: { week: key, focus: 'The reminder' } })
    const s = useHub.getState()
    // The records were made now, so the week looked at is the one today is in.
    const today: Snapshot = { ...SNAP, now: new Date() }
    const v = weekView(today, new Date(), { items: s.items, events: s.events }, RESPONSES)
    expect(v.key).toBe(key)
    expect(v.numbers.map((m) => m.def.id)).toEqual(['active', 'sessions', 'perWeek', 'new', 'attendance', 'returning', 'results', 'skills'])
    expect(v.progress.map((x) => [x.item.title, x.tasksDone])).toEqual([['Reminder', 1]])
    expect(v.decisions.map((d) => d.title)).toEqual(['Evening or morning?'])
    expect(v.attention.find((a) => a.id === 'late')?.text).toMatch(/^1 task or milestone is past/)
    expect(v.review?.data).toMatchObject({ focus: 'The reminder' })
    expect(ofKind(s.items, 'week')).toHaveLength(1)
    const text = weekText(v, 'this week', show)
    expect(text).toMatch(/Waiting for a decision\n- Evening or morning\?/)
    expect(text).toMatch(/Focus next week\nThe reminder/)
  })
  it('counts who crossed the two-week mark in the week', () => {
    const v = weekView(SNAP, NOW, { items: [], events: [] }, [])
    expect(v.running).toBe(true)
    expect(v.attention.find((a) => a.id === 'stopped')?.detail).toBe('Ben Example')
    expect(v.attention.find((a) => a.id === 'never')?.detail).toBe('Cy Example')
  })
})

describe('the hub stays in its place', () => {
  it('every measurement says how it is calculated', () => {
    for (const m of METRICS) expect(m.how.length, m.id).toBeGreaterThan(30)
    expect(new Set(METRICS.map((m) => m.id)).size).toBe(METRICS.length)
  })
  it('nothing under the scoring reads the hub or the research', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))
    for (const f of walk(join(process.cwd(), 'src/domain'))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/features\/hub|features\/research/)
  })
  it('the hub writes nothing to the app’s store', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : []))
    for (const f of walk(join(process.cwd(), 'src/features/hub'))) {
      const src = readFileSync(f, 'utf8')
      expect(src, f).not.toMatch(/useStore\.setState|useStore\.getState\(\)\.(?!cloudUid|demo|athletes|meId)[a-zA-Z]+\(/)
    }
  })
  it('the documented queries only read', () => {
    const sql = readFileSync(join(process.cwd(), 'supabase/queries/hub.sql'), 'utf8')
    const queries = sql.split(/\n(?=-- \d+\. )/).slice(1).map((b) => b.split('\n').filter((l) => !l.startsWith('--')).join('\n'))
    expect(queries.length).toBeGreaterThanOrEqual(10)
    for (const q of queries) { expect(q).toMatch(/^\s*select/i); expect(q).not.toMatch(/\b(insert|update|delete|drop|alter|truncate|grant)\b/i) }
  })
})
