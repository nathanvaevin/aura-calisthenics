/**
 * What the research responses add up to: counts, each question, each world, groups beside each other, and every
 * written answer as it was written. Pure functions over the stored responses (callers pass the ones that count:
 * `counted(rows)`, the owner's test runs left out).
 *
 * Rules: an original answer is never changed or replaced by a summary; a count of words is a count of words, not an
 * interpretation; small numbers are said to be small (`FEW`, `TOO_FEW`); nobody is sorted into a kind of person:
 * a group here is only "the people who gave this answer to that question".
 */
import { FEELINGS, STEPS, WORLDS, pathOf, stepById, worldById, type Step } from '@/features/research/study'
import { inWords, type StoredContact, type StoredResponse } from '@/features/research/stored'
import type { Tally } from './metrics'

/** Under this many answers, differences between things are not worth reading. */
export const FEW = 10
/** Under this many people, a group is not shown as a share at all. */
export const TOO_FEW = 5

/** A sentence for when there are too few answers to compare, or `null` when there are enough. */
export const fewNote = (n: number): string | null => (n >= FEW ? null : n === 0 ? 'No answers yet.' : `Too few to compare: ${n} ${n === 1 ? 'answer' : 'answers'}. Read them one by one.`)

const nameOf = (id: string) => worldById[id]?.name ?? id
const done = (r: StoredResponse) => r.status === 'completed'
const whenOf = (r: StoredResponse) => r.submitted_at ?? r.updated_at
const written = (s: string | undefined) => (s && s.trim() ? s : null)
const pct = (part: number, whole: number) => (whole > 0 ? (100 * part) / whole : null)

/** The steps one response met, in order: its own path. */
const pathFor = (r: StoredResponse) => pathOf(r.picked)

/** How far along its own path a response came: the index of the last step it saw. A finished one saw them all. */
const lastSeen = (r: StoredResponse, path: Step[]) => (done(r) ? path.length - 1 : Math.min(Math.max(r.step, 0), path.length - 1))

/** Whether a response got as far as a step. A step that was not on its path (no world chosen) was never reached. */
export function reached(r: StoredResponse, stepId: string): boolean {
  const path = pathFor(r), i = path.findIndex((s) => s.id === stepId)
  return i >= 0 && i <= lastSeen(r, path)
}

/** Whether a step could still have come up for a response: it was on its path, or the choice of worlds was never passed. */
const couldMeet = (r: StoredResponse, stepId: string) => {
  const path = pathFor(r)
  if (path.some((s) => s.id === stepId)) return true
  const pick = path.findIndex((s) => s.kind === 'pick')
  return !done(r) && lastSeen(r, path) <= pick
}

// ── The whole study ──────────────────────────────────────────────────────

export interface DropStep { stepId: string; ask: string; /** Responses that got this far. */ reached: number; /** Responses it could have come up for. */ n: number; /** Unfinished responses that stopped on this step. */ stopped: number }
export interface Summary {
  started: number
  completed: number
  /** Finished of started, in percent; `null` with nobody started. */
  rate: number | null
  /** Of finished responses, in seconds; `null` with none. */
  medianSeconds: number | null
  /** People who asked to be invited. */
  invited: number
  bySource: Tally[]
  byDay: { day: string; started: number; completed: number }[]
  dropOff: DropStep[]
  /** When the newest response began. */
  last: string | null
}

const dayOf = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export function summary(rows: StoredResponse[], contacts: StoredContact[] = []): Summary {
  const finished = rows.filter(done)
  const secs = finished.flatMap((r) => (typeof r.seconds === 'number' ? [r.seconds] : [])).sort((a, b) => a - b)
  const people = new Set(rows.map((r) => r.participant_id))
  const sources = new Map<string, number>()
  for (const r of rows) { const k = r.source || ''; sources.set(k, (sources.get(k) ?? 0) + 1) }
  const days = new Map<string, { day: string; started: number; completed: number }>()
  for (const r of rows) { const day = dayOf(r.started_at), d = days.get(day) ?? { day, started: 0, completed: 0 }; d.started++; if (done(r)) d.completed++; days.set(day, d) }
  return {
    started: rows.length,
    completed: finished.length,
    rate: pct(finished.length, rows.length),
    medianSeconds: secs.length ? (secs.length % 2 ? secs[(secs.length - 1) / 2] : (secs[secs.length / 2 - 1] + secs[secs.length / 2]) / 2) : null,
    invited: contacts.filter((c) => c.invite && people.has(c.participant_id)).length,
    bySource: [...sources].map(([id, count]) => ({ id: id || 'direct', label: id || 'The plain link', count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    byDay: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)),
    dropOff: STEPS.map((s) => ({
      stepId: s.id, ask: s.ask,
      reached: rows.filter((r) => reached(r, s.id)).length,
      n: rows.filter((r) => couldMeet(r, s.id)).length,
      stopped: rows.filter((r) => { if (done(r)) return false; const path = pathFor(r); return path[lastSeen(r, path)]?.id === s.id }).length,
    })),
    last: rows.length ? rows.reduce((a, r) => (r.started_at > a ? r.started_at : a), rows[0].started_at) : null,
  }
}

// ── One question ─────────────────────────────────────────────────────────

export interface OptionCount { id: string; label: string; count: number; /** Of those who answered, in percent. */ share: number | null }
export interface Written { responseId: string; text: string; at: string }
export interface QuestionStats {
  stepId: string
  ask: string
  kind: Step['kind']
  /** Responses that got as far as this question. */
  reached: number
  /** Of those, the ones that gave an answer. The rest skipped it. */
  answered: number
  /** For a question with choices. */
  options: OptionCount[]
  /** What was written under "something else". */
  other: Written[]
  /** For an open question: every answer, as written, newest first. */
  answers: Written[]
}

export function questionStats(step: Step, rows: StoredResponse[]): QuestionStats {
  const met = rows.filter((r) => reached(r, step.id))
  const out: QuestionStats = { stepId: step.id, ask: step.ask, kind: step.kind, reached: met.length, answered: 0, options: [], other: [], answers: [] }
  const newest = (a: Written, b: Written) => b.at.localeCompare(a.at)
  if (step.kind === 'text') {
    out.answers = met.flatMap((r) => { const t = written(r.answers[step.id]?.text); return t ? [{ responseId: r.id, text: t, at: whenOf(r) }] : [] }).sort(newest)
    out.answered = out.answers.length
  } else if (step.kind === 'one' || step.kind === 'many') {
    const given = met.filter((r) => { const a = r.answers[step.id]; return !!(a?.choice || a?.choices?.length || written(a?.text)) })
    out.answered = given.length
    out.options = step.options.map((o) => { const count = given.filter((r) => { const a = r.answers[step.id]; return a?.choice === o.id || !!a?.choices?.includes(o.id) }).length; return { id: o.id, label: o.label, count, share: pct(count, given.length) } })
    out.other = given.flatMap((r) => { const t = written(r.answers[step.id]?.text); return t ? [{ responseId: r.id, text: t, at: whenOf(r) }] : [] }).sort(newest)
  } else if (step.kind === 'guide') {
    const given = met.filter((r) => r.answers.guide?.choice)
    out.answered = given.length
    out.options = GUIDES.map((o) => { const count = given.filter((r) => r.answers.guide?.choice === o.id).length; return { ...o, count, share: pct(count, given.length) } })
  }
  return out
}

const GUIDES = [{ id: 'female', label: 'The female character' }, { id: 'male', label: 'The male character' }]

// ── The worlds ───────────────────────────────────────────────────────────

export interface WorldNote { responseId: string; text: string; feeling: string | null }
export interface WorldStats {
  id: string
  name: string
  /** Responses that got as far as the gallery, where every world is shown. */
  shown: number
  picked: number
  /** Picked of shown, in percent. */
  pickRate: number | null
  /** Times it was put first. */
  first: number
  /** Among those who put it in an order with at least one other world: its average place, 1 the best. */
  meanRank: number | null
  ranked: number
  love: number
  like: number
  no: number
  /** Times it was named as one not wanted. */
  rejected: number
  notes: WorldNote[]
  /** Times its place was taken for a world of one's own, and its light. */
  blendPlace: number
  blendAura: number
  /** Times it stood first in the gallery, and how often it was then picked. */
  shownFirst: number
  pickedWhenFirst: number
}

export function worldStats(rows: StoredResponse[]): WorldStats[] {
  const gallery = rows.filter((r) => reached(r, 'pick'))
  return WORLDS.map((w) => {
    const picked = gallery.filter((r) => r.picked.includes(w.id))
    const orders = rows.filter((r) => r.ranking.length > 1 && r.ranking.includes(w.id))
    const feel = (f: string) => rows.filter((r) => r.answers[`feel.${w.id}`]?.choice === f).length
    const first = gallery.filter((r) => r.answers.order?.choices?.[0] === w.id)
    return {
      id: w.id, name: w.name,
      shown: gallery.length, picked: picked.length, pickRate: pct(picked.length, gallery.length),
      first: rows.filter((r) => r.ranking[0] === w.id).length,
      meanRank: orders.length ? orders.reduce((a, r) => a + r.ranking.indexOf(w.id) + 1, 0) / orders.length : null,
      ranked: orders.length,
      love: feel('love'), like: feel('like'), no: feel('no'),
      rejected: rows.filter((r) => r.rejected.includes(w.id)).length,
      notes: rows.flatMap((r) => { const a = r.answers[`feel.${w.id}`], t = written(a?.text); return t ? [{ responseId: r.id, text: t, feeling: a?.choice ?? null }] : [] }),
      blendPlace: rows.filter((r) => r.blend?.place === w.id).length,
      blendAura: rows.filter((r) => r.blend?.aura === w.id).length,
      shownFirst: first.length, pickedWhenFirst: first.filter((r) => r.picked.includes(w.id)).length,
    }
  }).sort((a, b) => b.picked - a.picked || b.first - a.first || a.name.localeCompare(b.name))
}

/**
 * Whether standing first in the gallery went with being picked more: of all the times a world stood first, how
 * often it was picked, beside how often a world was picked anywhere. Two numbers to look at, not a test.
 */
export function positionCheck(rows: StoredResponse[]): { first: number; pickedWhenFirst: number; rateWhenFirst: number | null; rateOverall: number | null } {
  const gallery = rows.filter((r) => reached(r, 'pick')), withOrder = gallery.filter((r) => r.answers.order?.choices?.length)
  const pickedWhenFirst = withOrder.filter((r) => r.picked.includes(r.answers.order!.choices![0])).length
  const picks = gallery.reduce((a, r) => a + r.picked.length, 0)
  return { first: withOrder.length, pickedWhenFirst, rateWhenFirst: pct(pickedWhenFirst, withOrder.length), rateOverall: pct(picks, gallery.length * WORLDS.length) }
}

// ── Groups beside each other ─────────────────────────────────────────────

/** The questions a comparison can be split by: one answer each. */
export const SPLIT_BY = ['athlete', 'often', 'since', 'age', 'gender', 'guide'] as const
/** What can be compared across the groups: a question with choices, the worlds picked, or the world put first. */
export const COMPARE: { id: string; label: string }[] = [
  { id: 'picked', label: 'Worlds picked' },
  { id: 'top', label: 'World put first' },
  ...STEPS.filter((s) => s.kind === 'one' || s.kind === 'many').map((s) => ({ id: s.id, label: s.ask })),
]

export interface CrossGroup {
  id: string
  label: string
  /** People in the group. */
  n: number
  /** Of them, those the comparison has something from. */
  answered: number
  /** Too few people to read a share from. */
  few: boolean
  /** Counts, and each as a share of `answered` in percent. */
  tally: OptionCount[]
}
export interface CrossTab { by: string; byAsk: string; what: string; whatLabel: string; groups: CrossGroup[]; /** People who did not answer the question the split is by. */ unanswered: number }

const choiceOf = (r: StoredResponse, stepId: string) => r.answers[stepId]?.choice ?? null
const optionsOf = (stepId: string) => (stepId === 'guide' ? GUIDES : (() => { const s = stepById[stepId]; return s && 'options' in s ? s.options : [] })())

export function crossTab(rows: StoredResponse[], byStepId: string, what: string): CrossTab {
  const groups = optionsOf(byStepId), worlds = WORLDS.map((w) => ({ id: w.id, label: w.name }))
  const columns = what === 'picked' || what === 'top' ? worlds : optionsOf(what)
  const has = (r: StoredResponse) => (what === 'picked' ? reached(r, 'pick') : what === 'top' ? r.ranking.length > 0 : (() => { const a = r.answers[what]; return !!(a?.choice || a?.choices?.length) })())
  const hit = (r: StoredResponse, id: string) => (what === 'picked' ? r.picked.includes(id) : what === 'top' ? r.ranking[0] === id : (() => { const a = r.answers[what]; return a?.choice === id || !!a?.choices?.includes(id) })())
  return {
    by: byStepId, byAsk: stepById[byStepId]?.ask ?? byStepId, what, whatLabel: COMPARE.find((c) => c.id === what)?.label ?? what,
    unanswered: rows.filter((r) => !choiceOf(r, byStepId)).length,
    groups: groups.map((g) => {
      const members = rows.filter((r) => choiceOf(r, byStepId) === g.id), given = members.filter(has)
      return { id: g.id, label: g.label, n: members.length, answered: given.length, few: members.length < TOO_FEW, tally: columns.map((c) => { const count = given.filter((r) => hit(r, c.id)).length; return { id: c.id, label: c.label, count, share: pct(count, given.length) } }) }
    }),
  }
}

// ── Everything written ───────────────────────────────────────────────────

export interface OpenAnswer { responseId: string; stepId: string; ask: string; text: string; at: string }

/** Every written answer, as it was written: the open questions, "something else", the notes inside a world, the reason for not wanting one. */
export function openAnswers(rows: StoredResponse[]): OpenAnswer[] {
  const out: OpenAnswer[] = []
  for (const r of rows) {
    const add = (stepId: string, ask: string, text: string | undefined) => { const t = written(text); if (t) out.push({ responseId: r.id, stepId, ask, text: t, at: whenOf(r) }) }
    for (const s of STEPS) {
      if (s.kind === 'text') add(s.id, s.ask, r.answers[s.id]?.text)
      else if (s.kind === 'many' && s.other) add(s.id, `${s.ask} (something else)`, r.answers[s.id]?.text)
      else if (s.kind === 'explore') for (const id of r.picked) add(`feel.${id}`, `Inside ${nameOf(id)}`, r.answers[`feel.${id}`]?.text)
      else if (s.kind === 'reject') add('reject', s.ask, r.answers.reject?.text)
    }
  }
  return out
}

/** The written answers that are ideas and suggestions: a world that is missing, a wish, why a world is not wanted, a note inside one. */
export const ideasOf = (rows: StoredResponse[]) => openAnswers(rows).filter((a) => a.stepId === 'missing' || a.stepId === 'wish' || a.stepId === 'reject' || a.stepId.startsWith('feel.'))

const STOP = new Set('a an and are as at be because been but by can could did do does for from get got had has have he her him his how i if in into is it its just like me more most my no not of on or our out so some than that the their them then there these they this to too up us very was we were what when where which who why will with would you your about also all am any been being more much one only other over own same she should such through until while im ive dont cant its lot really'.split(' '))

export interface Term { term: string; /** Different responses it occurs in. */ count: number; responseIds: string[] }

/**
 * Words and two-word phrases that come back in different responses. A count of words, nothing more: it does not
 * know what anyone meant. Lower-case, common words left out, nothing merged ("strong" and "stronger" stay two).
 */
export function terms(answers: Pick<OpenAnswer, 'responseId' | 'text'>[], min = 2): Term[] {
  const seen = new Map<string, Set<string>>()
  const note = (term: string, id: string) => { const s = seen.get(term) ?? new Set<string>(); s.add(id); seen.set(term, s) }
  for (const a of answers) {
    const words = a.text.toLowerCase().replace(/[’']/g, '').split(/[^a-zà-ÿ]+/).filter(Boolean)
    words.forEach((w, i) => {
      if (STOP.has(w) || w.length < 3) return
      note(w, a.responseId)
      const next = words[i + 1]
      if (next && !STOP.has(next) && next.length >= 3) note(`${w} ${next}`, a.responseId)
    })
  }
  return [...seen].filter(([, ids]) => ids.size >= min).map(([term, ids]) => ({ term, count: ids.size, responseIds: [...ids] })).sort((a, b) => b.count - a.count || Number(b.term.includes(' ')) - Number(a.term.includes(' ')) || a.term.localeCompare(b.term))
}

// ── One response, complete ───────────────────────────────────────────────

export type StepState = 'answered' | 'skipped' | 'stopped' | 'not reached' | 'not shown'
export interface StepView { stepId: string; ask: string; kind: Step['kind']; state: StepState; /** The answer in words; empty when there is none. */ inWords: string; /** What was written, apart from what was tapped. */ text?: string }
export interface ResponseView {
  id: string
  status: StoredResponse['status']
  startedAt: string
  submittedAt: string | null
  seconds: number | null
  /** How far, along this response's own path. */
  step: number
  stepsTotal: number
  source: string | null
  consentVersion: string
  consentAt: string
  /** Every question in the study's order, answered or not. */
  steps: StepView[]
  /** The worlds chosen, with the reaction to each and its place in the order. */
  worlds: { id: string; name: string; feeling: string | null; note: string | null; rank: number | null }[]
  ranking: string[]
  blend: { place: string; aura: string } | null
  rejected: string[]
  rejectNote: string | null
  /** The order the gallery was shown in, by name. */
  order: string[]
  guide: string | null
  /** Whether the worlds were seen live or as stills. */
  seen: string | null
  /** Only when this person asked to be invited. */
  contact: { name: string | null; email: string | null; athleteId: string | null; invite: boolean } | null
}

const feelingLabel = (id: string | undefined) => FEELINGS.find((f) => f.id === id)?.label ?? null

/** One participant's complete response, in the study's order, in their words. */
export function responseView(row: StoredResponse, contact?: StoredContact | null): ResponseView {
  const path = pathFor(row), last = lastSeen(row, path)
  const worlds = row.picked.map((id) => { const a = row.answers[`feel.${id}`], i = row.ranking.indexOf(id); return { id, name: nameOf(id), feeling: feelingLabel(a?.choice), note: written(a?.text), rank: row.ranking.length > 1 && i >= 0 ? i + 1 : null } })
  const words = (s: Step): { inWords: string; text?: string } => {
    switch (s.kind) {
      case 'text': case 'one': case 'many': return { inWords: inWords(s, row.answers[s.id]), text: written(row.answers[s.id]?.text) ?? undefined }
      case 'guide': return { inWords: GUIDES.find((g) => g.id === row.answers.guide?.choice)?.label ?? '' }
      case 'pick': return { inWords: row.picked.length ? row.picked.map(nameOf).join(', ') : reached(row, 'matters') ? 'None of these' : '' }
      case 'explore': return { inWords: worlds.filter((w) => w.feeling || w.note).map((w) => `${w.name}: ${[w.feeling, w.note].filter(Boolean).join(' · ')}`).join('; ') }
      case 'rank': return { inWords: row.ranking.length > 1 ? row.ranking.map((id, i) => `${i + 1}. ${nameOf(id)}`).join('  ') : '' }
      case 'blend': return { inWords: row.blend ? `The place of ${nameOf(row.blend.place)}, the light of ${nameOf(row.blend.aura)}` : '' }
      case 'reject': return { inWords: [row.rejected.map(nameOf).join(', '), written(row.answers.reject?.text)].filter(Boolean).join(' · ') || (done(row) || last > path.findIndex((p) => p.id === s.id) ? s.none : ''), text: written(row.answers.reject?.text) ?? undefined }
      case 'contact': return { inWords: contact?.invite ? 'Asked to be invited' : done(row) ? 'No name left' : '' }
    }
  }
  return {
    id: row.id, status: row.status, startedAt: row.started_at, submittedAt: row.submitted_at, seconds: row.seconds, step: row.step, stepsTotal: row.steps || path.length,
    source: row.source, consentVersion: row.consent_version, consentAt: row.consent_at,
    steps: STEPS.map((s) => {
      const i = path.findIndex((p) => p.id === s.id), w = words(s)
      const state: StepState = i < 0 ? (done(row) || last > path.findIndex((p) => p.kind === 'pick') ? 'not shown' : 'not reached') : i > last ? 'not reached' : w.inWords ? 'answered' : !done(row) && i === last ? 'stopped' : 'skipped'
      return { stepId: s.id, ask: s.ask, kind: s.kind, state, ...w }
    }),
    worlds, ranking: row.ranking.map(nameOf), blend: row.blend ? { place: nameOf(row.blend.place), aura: nameOf(row.blend.aura) } : null,
    rejected: row.rejected.map(nameOf), rejectNote: written(row.answers.reject?.text),
    order: (row.answers.order?.choices ?? []).map(nameOf),
    guide: GUIDES.find((g) => g.id === row.answers.guide?.choice)?.label ?? null,
    seen: row.answers.seen?.choice === 'stills' ? 'Stills, not the live worlds' : row.answers.seen?.choice === '3d' ? 'The live worlds' : null,
    contact: contact ? { name: contact.name, email: contact.email, athleteId: contact.athlete_id, invite: contact.invite } : null,
  }
}

/** A length of time in words: `6 min`, `45 s`. */
export const minutes = (seconds: number | null) => (seconds === null ? '–' : seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`)

/** Every response as a row of a table to download, the answers in words. */
export function toCsv(rows: StoredResponse[], contacts: StoredContact[] = []): string {
  const asked = STEPS.filter((s) => s.kind === 'text' || s.kind === 'one' || s.kind === 'many')
  const head = ['id', 'status', 'started_at', 'submitted_at', 'seconds', 'step', 'steps', 'source', 'asked_to_be_invited', ...asked.map((s) => s.id), 'guide', 'worlds_picked', 'reactions', 'ranking', 'own_place', 'own_light', 'not_wanted', 'not_wanted_why', 'order_shown']
  const cell = (v: unknown) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const lines = rows.map((r) => {
    const v = responseView(r, contacts.find((c) => c.participant_id === r.participant_id))
    return [r.id, r.status, r.started_at, r.submitted_at, r.seconds, r.step, r.steps, r.source, v.contact?.invite ? 'yes' : 'no', ...asked.map((s) => inWords(s, r.answers[s.id])), v.guide,
      v.worlds.map((w) => w.name).join('; '), v.worlds.map((w) => `${w.name}: ${[w.feeling, w.note].filter(Boolean).join(' / ')}`).join('; '), v.ranking.join('; '), v.blend?.place, v.blend?.aura, v.rejected.join('; '), v.rejectNote, v.order.join('; ')].map(cell).join(',')
  })
  return [head.join(','), ...lines].join('\n')
}
