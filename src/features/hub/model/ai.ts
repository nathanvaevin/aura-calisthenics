/**
 * AI as an analytical assistant (the fifth brief §7, the sixth §7), prepared without giving an AI any way into the
 * platform. The app has no server that could ask a model (there is no place to keep a key that athletes cannot read),
 * so the hub does it by hand, in two steps the owner takes:
 *
 *   1. `buildBrief` writes what the hub knows as a text for an AI: the measurements with how they are calculated,
 *      the findings, the research in counts, and, only if the owner chooses, what participants wrote. No name, no
 *      email, no account id: athletes are counts, responses are `R1`, `R2`…
 *   2. `parseAnswer` reads what the AI answered. A hypothesis is accepted only if it names sources that are in the
 *      brief; anything else is refused and said to be. What is accepted becomes an insight marked as an AI's
 *      hypothesis, linked to its sources, and waits for the owner.
 *
 * An AI changes nothing: not the app, not an athlete's record, not the scoring, not a course.
 */
import { STEPS, worldById } from '@/features/research/study'
import type { Range, Ref, Snapshot } from './types'
import { show } from './types'
import { rangeLabel } from './time'
import { METRICS, byCourse, measure } from './metrics'
import type { Finding, Resp } from './insights'

export interface Brief { text: string; sources: Record<string, Ref> }

const WRITTEN = ['start', 'stay', 'good', 'goal', 'missing', 'wish'] as const

export function buildBrief(snap: Snapshot, range: Range, responses: Resp[], found: Finding[], opts: { written: boolean }): Brief {
  const sources: Record<string, Ref> = {}
  const period = rangeLabel(range)
  const metrics = METRICS.map((m) => {
    const v = measure(m.id, snap, range)
    sources[`metric:${m.id}`] = { type: 'metric', id: m.id, label: m.name, value: show(v.value, m.unit), at: period }
    return { source: `metric:${m.id}`, name: m.name, value: v.value === null ? null : Math.round(v.value * 10) / 10, unit: m.unit, n: v.n, known_as: m.basis, how: m.how, ...(v.note ? { note: v.note } : {}) }
  })
  const courses = byCourse('activeShare', snap, range).map((c, i) => {
    const id = `course:${i + 1}`
    sources[id] = { type: 'course', id: c.course.id, label: c.course.title, value: `${show(c.measure.value, 'percent')} active`, at: period }
    return { source: id, title: c.course.title, format: c.course.format, own_pace: !!c.course.personal, athletes: c.measure.of ?? 0, active_share: c.measure.value === null ? null : Math.round(c.measure.value) }
  })
  const findings = found.filter((f) => f.basis !== 'action').map((f, i) => {
    const id = `finding:${i + 1}`
    sources[id] = { type: 'metric', id: f.key, label: f.title, value: f.detail.slice(0, 200) }
    if (f.refs[0]) sources[id] = { ...f.refs[0], label: f.title, value: f.detail.slice(0, 200) }
    return { source: id, known_as: f.basis, statement: f.title, detail: f.detail, how: f.how }
  })
  const rows = responses.filter((r) => r.source !== 'test')
  const tally = (id: string) => {
    const step = STEPS.find((s) => s.id === id), count = new Map<string, number>()
    for (const r of rows) for (const c of r.answers[id]?.choices ?? (r.answers[id]?.choice ? [r.answers[id]!.choice!] : [])) count.set(c, (count.get(c) ?? 0) + 1)
    sources[`question:${id}`] = { type: 'question', id, label: step?.ask ?? id }
    return { source: `question:${id}`, asked: step?.ask, answers: Object.fromEntries([...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => [(step && 'options' in step ? step.options.find((o) => o.id === k)?.label : undefined) ?? k, n])) }
  }
  const worlds = new Map<string, { chosen: number; first: number; not_wanted: number }>()
  for (const r of rows) {
    for (const w of r.picked) { const x = worlds.get(w) ?? { chosen: 0, first: 0, not_wanted: 0 }; x.chosen++; worlds.set(w, x) }
    if (r.ranking[0]) { const x = worlds.get(r.ranking[0]) ?? { chosen: 0, first: 0, not_wanted: 0 }; x.first++; worlds.set(r.ranking[0], x) }
    for (const w of r.rejected) { const x = worlds.get(w) ?? { chosen: 0, first: 0, not_wanted: 0 }; x.not_wanted++; worlds.set(w, x) }
  }
  const written = opts.written ? rows.flatMap((r, i) => {
    const id = `R${i + 1}`, said = WRITTEN.flatMap((q) => (r.answers[q]?.text?.trim() ? [{ question: STEPS.find((s) => s.id === q)?.ask ?? q, answer: r.answers[q]!.text!.trim() }] : []))
    if (!said.length) return []
    sources[id] = { type: 'response', id: r.id, label: `Response of ${r.started_at.slice(0, 10)}`, value: said[0].answer.slice(0, 120) }
    return [{ source: id, said }]
  }) : []
  for (const [w, x] of worlds) sources[`world:${w}`] = { type: 'world', id: w, label: worldById[w]?.name ?? w, value: `chosen by ${x.chosen}, first for ${x.first}, not wanted by ${x.not_wanted}` }

  const data = {
    about: 'Aurathletics, a calisthenics coaching platform. Figures of one coach’s athletes. Small numbers: differences can be chance.',
    period, athletes: snap.athletes.length, sample_data: snap.sample,
    measurements: metrics, courses, findings,
    research: {
      study: 'The Why Behind Movement', started: rows.length, finished: rows.filter((r) => r.status === 'completed').length,
      questions: ['hard', 'often', 'since', 'how', 'matters', 'athlete', 'age'].map(tally),
      universes: [...worlds].sort((a, b) => b[1].chosen - a[1].chosen).map(([w, x]) => ({ source: `world:${w}`, name: worldById[w]?.name ?? w, ...x })),
      ...(opts.written ? { written_answers: written } : { written_answers: 'not included' }),
    },
  }
  const text = [
    'You are helping a calisthenics coach understand his platform. Below is everything you may use, as JSON. Every part has a "source" id.',
    '',
    'Rules:',
    '- Use only what is in the data. Do not invent a number, a name or a quote.',
    '- Activity shows what people did in the app. It does not show motivation or how someone feels. Do not claim it does.',
    '- Do not say one thing caused another. Say what it could mean and how it could be tested.',
    '- Each idea must name the source ids it rests on. An idea with no source will be thrown away.',
    '- At most eight ideas. Prefer few and well supported.',
    '',
    'Answer with JSON only, in this shape:',
    '{"hypotheses":[{"title":"one sentence","reasoning":"two or three sentences: what in the data points to it, and what else could explain it","sources":["metric:returning","R3"],"test":"how the coach could check it","suggested_task":"one concrete next step, or null"}]}',
    '',
    'DATA',
    JSON.stringify(data, null, 1),
  ].join('\n')
  return { text, sources }
}

export interface AiDraft { title: string; body: string; refs: Ref[]; task: string | null }

/** What an AI answered, read strictly: only hypotheses that name sources from the brief are kept. */
export function parseAnswer(answer: string, sources: Record<string, Ref>): { drafts: AiDraft[]; refused: { title: string; why: string }[]; error: string | null } {
  const start = answer.indexOf('{'), end = answer.lastIndexOf('}')
  if (start < 0 || end <= start) return { drafts: [], refused: [], error: 'No JSON was found in what you pasted. Ask the AI to answer with the JSON only.' }
  let parsed: unknown
  try { parsed = JSON.parse(answer.slice(start, end + 1)) } catch { return { drafts: [], refused: [], error: 'The JSON could not be read. Ask the AI to answer again with the JSON only.' } }
  const list = (parsed as { hypotheses?: unknown }).hypotheses
  if (!Array.isArray(list)) return { drafts: [], refused: [], error: 'The answer has no list called "hypotheses".' }
  const drafts: AiDraft[] = [], refused: { title: string; why: string }[] = []
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  for (const h of list.slice(0, 20) as Record<string, unknown>[]) {
    const title = str(h?.title).slice(0, 280)
    if (!title) { refused.push({ title: '(no title)', why: 'It has no title.' }); continue }
    const named = Array.isArray(h.sources) ? h.sources.map(str).filter(Boolean) : []
    const refs = [...new Set(named)].filter((id) => sources[id]).map((id) => sources[id])
    if (!refs.length) { refused.push({ title, why: named.length ? `It names sources that are not in the brief (${named.slice(0, 3).join(', ')}).` : 'It names no source.' }); continue }
    const body = [str(h.reasoning), str(h.test) && `How to check it: ${str(h.test)}`].filter(Boolean).join('\n\n').slice(0, 4000)
    drafts.push({ title, body, refs, task: str(h.suggested_task) || null })
  }
  return { drafts, refused, error: null }
}
