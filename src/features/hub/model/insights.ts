/**
 * What the hub notices by itself: findings worked out by fixed rules from measured data and from research answers.
 * Each says how it is known (`basis`), how it was worked out (`how`) and what it rests on (`refs`), so it can be
 * checked. A rule never explains: it reports a fact or a pattern, or recommends looking at something. Explanations
 * are hypotheses, and those come from the owner or from an AI, marked as such.
 */
import { skillById } from '@/domain/catalog'
import { STEPS, worldById } from '@/features/research/study'
import type { Basis, Range, Ref, Snapshot } from './types'
import { show } from './types'
import { DAY, rangeLabel } from './time'
import { INACTIVE_DAYS, attendanceOf, byCourse, change, groupOf, inactiveAt, liveCourses, metricById, neverTrained, sessionsIn, skillsReached } from './metrics'
import { compare } from './experiments'
import { ofKind, type ExperimentData, type HubItem } from './items'

/** The questions the intelligence section answers (the fifth brief, §7), in its order. */
export const QUESTIONS = [
  ['engagement', 'Which courses have the strongest engagement?'],
  ['stopped', 'Which athletes have stopped training?'],
  ['used', 'What is used most?'],
  ['worlds', 'Which universes attract the most interest?'],
  ['struggle', 'Where do athletes struggle?'],
  ['retention', 'Which changes appear to improve retention?'],
  ['next', 'What should we look at next?'],
] as const
export type QuestionId = (typeof QUESTIONS)[number][0]

export interface Finding {
  /** The same finding has the same key, so one that was kept is not kept twice. */
  key: string
  question: QuestionId
  basis: Basis
  title: string
  detail: string
  how: string
  refs: Ref[]
}

/** A research response, as far as the rules read it. */
export interface Resp { id: string; status: string; source: string | null; step: number; steps: number; picked: string[]; ranking: string[]; rejected: string[]; answers: Record<string, { text?: string; choice?: string; choices?: string[] }>; started_at: string }

const few = (n: number) => (n < 10 ? ` With ${n}, a difference can be chance.` : '')
const pct = (v: number | null) => show(v, 'percent')

export function findings(snap: Snapshot, range: Range, responses: Resp[], items: HubItem[]): Finding[] {
  const out: Finding[] = []
  const period = rangeLabel(range), at = snap.now.toISOString().slice(0, 10)
  const add = (f: Omit<Finding, 'key'> & { key: string }) => out.push({ ...f, key: `${f.key}@${period}` })
  const metricRef = (id: string, value: string): Ref => ({ type: 'metric', id, label: metricById[id]?.name ?? id, value, at: period })

  // ── Engagement by course ──
  const courses = liveCourses(snap)
  const shares = byCourse('activeShare', snap, range).filter((c) => c.measure.value !== null && (c.measure.of ?? 0) > 0)
  if (shares.length >= 2) {
    const sorted = shares.slice().sort((a, b) => b.measure.value! - a.measure.value!), top = sorted[0], low = sorted[sorted.length - 1]
    add({
      key: 'engagement:share', question: 'engagement', basis: 'pattern',
      title: `${top.course.title} has the largest share of active athletes: ${pct(top.measure.value)}`,
      detail: `${top.measure.n} of its ${top.measure.of} athletes finished a session in the period. The smallest share is ${low.course.title}: ${pct(low.measure.value)} (${low.measure.n} of ${low.measure.of}). This compares courses; it does not say what about a course makes the difference.${few(Math.min(top.measure.of ?? 0, low.measure.of ?? 0))}`,
      how: metricById.activeShare.how,
      refs: sorted.map((c) => ({ type: 'course' as const, id: c.course.id, label: c.course.title, value: `${pct(c.measure.value)} active (${c.measure.n} of ${c.measure.of}) · ${c.course.format}${c.course.personal ? ', own pace' : ''}`, at: period })),
    })
  } else if (courses.length < 2) {
    add({ key: 'engagement:one', question: 'engagement', basis: 'measured', title: 'There are not two courses with athletes to compare yet', detail: 'A comparison needs at least two courses that are not drafts and have athletes enrolled.', how: 'Counted from the courses and enrolments on this device.', refs: courses.map((c) => ({ type: 'course' as const, id: c.id, label: c.title })) })
  }
  const att = courses.filter((c) => !c.personal).map((c) => ({ c, a: attendanceOf(snap, range, groupOf(c)) })).filter((x) => x.a.planned > 0)
  if (att.length >= 2) {
    const sorted = att.sort((a, b) => b.a.done / b.a.planned - a.a.done / a.a.planned), top = sorted[0], low = sorted[sorted.length - 1]
    add({
      key: 'engagement:attendance', question: 'engagement', basis: 'pattern',
      title: `Attendance is highest in ${top.c.title} and lowest in ${low.c.title}`,
      detail: `${top.c.title}: ${top.a.done} of ${top.a.planned} planned sessions done (${pct((100 * top.a.done) / top.a.planned)}). ${low.c.title}: ${low.a.done} of ${low.a.planned} (${pct((100 * low.a.done) / low.a.planned)}).`,
      how: metricById.attendance.how,
      refs: sorted.map((x) => ({ type: 'course' as const, id: x.c.id, label: x.c.title, value: `${x.a.done} of ${x.a.planned} planned sessions done`, at: period })),
    })
  }

  // ── Who stopped ──
  const stopped = inactiveAt(snap, 'all', snap.now), never = neverTrained(snap, 'all')
  if (snap.athletes.length) {
    add({
      key: 'stopped:list', question: 'stopped', basis: 'measured',
      title: stopped.length ? `${stopped.length} of ${snap.athletes.length} athletes have not recorded a session for ${INACTIVE_DAYS} days or more` : `Nobody who trained before has been away for ${INACTIVE_DAYS} days`,
      detail: stopped.length ? 'They finished sessions before. The app sees that they stopped recording, not why: they may train without the app.' : 'Everyone who has finished a session finished one in the last two weeks.',
      how: metricById.inactive.how,
      refs: stopped.slice(0, 20).map((s) => ({ type: 'athlete' as const, id: s.athlete.id, label: s.athlete.name, value: `last session ${s.daysAway} days ago`, at })),
    })
    if (never.length) add({
      key: 'stopped:never', question: 'stopped', basis: 'measured',
      title: `${never.length} ${never.length === 1 ? 'athlete has' : 'athletes have'} a profile and no finished session`,
      detail: 'They joined and have not recorded a session in the app yet.',
      how: metricById.never.how,
      refs: never.slice(0, 20).map((a) => ({ type: 'athlete' as const, id: a.id, label: a.name, value: `joined ${a.joinedAt.slice(0, 10)}`, at })),
    })
  }

  // ── What is used ──
  const logs = sessionsIn(snap, 'all', range)
  if (logs.length) {
    const by = { course: 0, library: 0, goal: 0 }
    for (const l of logs) by[l.source.type]++
    const order = (Object.entries(by) as [keyof typeof by, number][]).sort((a, b) => b[1] - a[1])
    const word = { course: 'course sessions', library: 'library workouts', goal: 'sessions towards a goal' }
    add({
      key: 'used:sessions', question: 'used', basis: 'measured',
      title: `Most finished sessions are ${word[order[0][0]]}: ${order[0][1]} of ${logs.length}`,
      detail: `${order.map(([k, n]) => `${n} ${word[k]}`).join(', ')}. The app records what is finished, not which screens are opened: how often the skill tree, the library or Personalize are looked at is not measured.`,
      how: 'Finished sessions in the period, counted by where they were started from.',
      refs: [metricRef('sessions', `${logs.length} sessions: ${order.map(([k, n]) => `${n} ${k}`).join(', ')}`)],
    })
  }
  const reached = skillsReached(snap, range, 'all')
  if (reached.length) {
    const count = new Map<string, number>()
    for (const r of reached) count.set(r.skillId, (count.get(r.skillId) ?? 0) + 1)
    const top = [...count].sort((a, b) => b[1] - a[1]).slice(0, 5)
    add({
      key: 'used:skills', question: 'used', basis: 'self',
      title: `${reached.length} skills were reached in the period; most often ${skillById[top[0][0]]?.name ?? top[0][0]}`,
      detail: `${top.map(([id, n]) => `${skillById[id]?.name ?? id} (${n})`).join(', ')}. Self-reported results are included.`,
      how: metricById.skills.how,
      refs: [metricRef('skills', `${reached.length} reached`)],
    })
  }

  // ── Research: the universes ──
  const rows = responses.filter((r) => r.source !== 'test'), saw = rows.filter((r) => r.picked.length > 0)
  if (saw.length) {
    const picked = new Map<string, number>(), first = new Map<string, number>(), notWanted = new Map<string, number>()
    for (const r of saw) { for (const w of r.picked) picked.set(w, (picked.get(w) ?? 0) + 1); if (r.ranking[0]) first.set(r.ranking[0], (first.get(r.ranking[0]) ?? 0) + 1) }
    for (const r of rows) for (const w of r.rejected) notWanted.set(w, (notWanted.get(w) ?? 0) + 1)
    const top = [...picked].sort((a, b) => b[1] - a[1]), name = (id: string) => worldById[id]?.name ?? id
    add({
      key: 'worlds:picked', question: 'worlds', basis: 'research',
      title: `${name(top[0][0])} was chosen most: by ${top[0][1]} of ${saw.length} participants`,
      detail: `${top.slice(0, 5).map(([id, n]) => `${name(id)} ${n}`).join(', ')}. Someone could choose up to five.${few(saw.length)}`,
      how: 'Participants who chose at least one universe; each universe counted once for each participant who chose it. Test runs are left out.',
      refs: [{ type: 'study', id: 'why-1', label: 'The Why Behind Movement', value: `${saw.length} participants chose universes`, at }, ...top.slice(0, 6).map(([id, n]) => ({ type: 'world' as const, id, label: name(id), value: `chosen by ${n}, ranked first by ${first.get(id) ?? 0}`, at }))],
    })
    const firsts = [...first].sort((a, b) => b[1] - a[1])
    if (firsts.length) add({
      key: 'worlds:first', question: 'worlds', basis: 'research',
      title: `${name(firsts[0][0])} was ranked first most often: ${firsts[0][1]} times`,
      detail: `${firsts.slice(0, 5).map(([id, n]) => `${name(id)} ${n}`).join(', ')}. A favourite says more than a choice among five.${few(saw.length)}`,
      how: 'The universe each participant put first. Someone who chose one universe has that one as their first.',
      refs: firsts.slice(0, 6).map(([id, n]) => ({ type: 'world' as const, id, label: name(id), value: `ranked first by ${n}`, at })),
    })
    const no = [...notWanted].sort((a, b) => b[1] - a[1])
    if (no.length) add({
      key: 'worlds:rejected', question: 'worlds', basis: 'research',
      title: `${name(no[0][0])} is the one most often not wanted: ${no[0][1]} times`,
      detail: `${no.slice(0, 5).map(([id, n]) => `${name(id)} ${n}`).join(', ')}. Read what people wrote about it before deciding anything.`,
      how: 'Universes tapped under “Is there one you would not want?”.',
      refs: no.slice(0, 6).map(([id, n]) => ({ type: 'world' as const, id, label: name(id), value: `not wanted by ${n}`, at })),
    })
  } else {
    add({ key: 'worlds:none', question: 'worlds', basis: 'research', title: 'No participant has chosen a universe yet', detail: rows.length ? `${rows.length} ${rows.length === 1 ? 'person has' : 'people have'} started the research; none has reached the universes.` : 'The research has no responses yet. Send the link first.', how: 'Counted from the research responses. Test runs are left out.', refs: [{ type: 'study', id: 'why-1', label: 'The Why Behind Movement', value: `${rows.length} responses`, at }] })
  }

  // ── Where athletes struggle ──
  const hard = STEPS.find((s) => s.id === 'hard'), answeredHard = rows.filter((r) => r.answers.hard?.choices?.length)
  if (hard && 'options' in hard && answeredHard.length) {
    const count = new Map<string, number>()
    for (const r of answeredHard) for (const c of r.answers.hard!.choices!) count.set(c, (count.get(c) ?? 0) + 1)
    const top = [...count].sort((a, b) => b[1] - a[1]), label = (id: string) => hard.options.find((o) => o.id === id)?.label ?? id
    add({
      key: 'struggle:hard', question: 'struggle', basis: 'research',
      title: `What gets in the way most: ${label(top[0][0])} (${top[0][1]} of ${answeredHard.length})`,
      detail: `${top.slice(0, 5).map(([id, n]) => `${label(id)} ${n}`).join(', ')}. People could tap several. It is what they say, not what was measured.${few(answeredHard.length)}`,
      how: 'Answers to “What gets in the way?”, counted for each participant who answered it.',
      refs: [{ type: 'question', id: 'hard', label: hard.ask, value: `${answeredHard.length} answered`, at }, ...answeredHard.slice(0, 12).map((r) => ({ type: 'response' as const, id: r.id, label: `Response of ${r.started_at.slice(0, 10)}`, value: r.answers.hard!.choices!.map(label).join(', ') }))],
    })
  }
  // The planned sessions done least often: where a written course loses people.
  const missed: { title: string; course: string; courseId: string; done: number; planned: number }[] = []
  for (const course of courses.filter((c) => !c.personal)) {
    const enrolled = snap.enrollments.filter((e) => e.courseId === course.id)
    course.weeks.forEach((w, wi) => w.sessions.forEach((s) => {
      const date = new Date(`${course.startDate}T00:00:00`); date.setDate(date.getDate() + wi * 7 + s.day)
      if (date < range.from || date >= range.to || date > snap.now) return
      const due = enrolled.filter((e) => new Date(e.joinedAt).getTime() - DAY <= date.getTime())
      if (due.length < 3) return
      const done = due.filter((e) => snap.logs.some((l) => l.athleteId === e.athleteId && l.source.type === 'course' && l.source.sessionId === s.id)).length
      missed.push({ title: `${s.title} (week ${wi + 1})`, course: course.title, courseId: course.id, done, planned: due.length })
    }))
  }
  if (missed.length >= 3) {
    const low = missed.sort((a, b) => a.done / a.planned - b.done / b.planned).slice(0, 3)
    add({
      key: 'struggle:sessions', question: 'struggle', basis: 'pattern',
      title: `The session done least: ${low[0].title} in ${low[0].course} (${low[0].done} of ${low[0].planned})`,
      detail: `${low.map((m) => `${m.title}, ${m.course}: ${m.done} of ${m.planned}`).join('. ')}. It shows which sessions were skipped, not whether they were too hard, too long or badly timed.`,
      how: 'For each planned session of a written course in the period: athletes enrolled by then who finished it. Sessions planned for fewer than three athletes are left out.',
      refs: low.map((m) => ({ type: 'course' as const, id: m.courseId, label: `${m.course}: ${m.title}`, value: `${m.done} of ${m.planned} did it`, at: period })),
    })
  }

  // ── What appears to improve retention: only from experiments ──
  // An experiment counts once its two readings can be compared: one measured on the day it started says nothing yet.
  const measured = ofKind(items, 'experiment').filter((e) => compare(e.data as ExperimentData, snap.now)?.diff != null)
  if (measured.length) {
    for (const e of measured) {
      const d = e.data as ExperimentData, c = compare(d, snap.now)
      if (!c) continue
      add({ key: `retention:${e.id}`, question: 'retention', basis: 'pattern', title: `${e.title}: ${c.says}`, detail: `Before ${c.before}, after ${c.after}. ${c.cautions[0]}`, how: `${metricById[d.metric ?? '']?.how ?? ''} Taken over the same number of days before and after the change.`, refs: [{ type: 'item', id: e.id, label: e.title, value: c.says, at }] })
    }
  } else {
    add({ key: 'retention:none', question: 'retention', basis: 'measured', title: 'Nothing can be said yet: no experiment has been measured', detail: 'Whether a change helps athletes come back can only be seen by measuring before and after it. Until an experiment has a result, any answer here would be a guess.', how: 'Counted from the experiments in the hub that have a result.', refs: [] })
  }

  // ── What to look at next: recommendations, each resting on a finding above ──
  const by = (key: string) => out.find((f) => f.key.startsWith(key))
  const act = (key: string, title: string, detail: string, from: Finding | undefined, more: Ref[] = []) => { if (from) add({ key: `next:${key}`, question: 'next', basis: 'action', title, detail, how: `Follows from: “${from.title}”.`, refs: [...from.refs.slice(0, 8), ...more] }) }
  if (stopped.length) act('ask-stopped', `Ask the ${stopped.length} who stopped what got in the way`, 'A message from you tells more than the numbers can. Note what they say as an insight, so it can become a project.', by('stopped:list'))
  if (never.length) act('never', `Look at why ${never.length} joined and did not start`, 'Compare when they joined with what the first week asks of them.', by('stopped:never'))
  const ret = change('returning', snap, range)
  if (ret.diff !== null && ret.diff < -10) add({ key: 'next:returning', question: 'next', basis: 'action', title: `The return rate fell by ${Math.round(-ret.diff)} points: find out what was different`, detail: `${pct(ret.now.value)} of those who trained in the period before trained again, against ${pct(ret.was.value)} before that. Check holidays, a course ending, or a change you made.`, how: metricById.returning.how, refs: [metricRef('returning', `${pct(ret.was.value)} → ${pct(ret.now.value)}`)] })
  act('missed', 'Review the sessions that were skipped most', 'Open the course and look at where those sessions sit in the week, how long they are, and what comes before them.', by('struggle:sessions'))
  act('world', 'Decide what the most chosen universe needs next', 'Read what participants wrote about it, then make a project if you want to take it further. It is a sketch until you choose it.', by('worlds:picked'))
  const done = rows.filter((r) => r.status === 'completed').length
  if (rows.length >= 5 && done / rows.length < 0.7) add({ key: 'next:dropoff', question: 'next', basis: 'action', title: `${rows.length - done} of ${rows.length} did not finish the research: look at where they stop`, detail: 'The research page shows how many reached each question. A step where many stop may be too long or unclear.', how: 'Responses started, and those handed in. Test runs are left out.', refs: [{ type: 'study', id: 'why-1', label: 'The Why Behind Movement', value: `${done} of ${rows.length} finished`, at }] })
  if (!measured.length && (stopped.length || never.length)) add({ key: 'next:experiment', question: 'next', basis: 'action', title: 'Try one change on purpose, and measure it', detail: 'Choose one thing that might help athletes come back, make it an experiment, and take the starting measurement on the day you make the change.', how: 'There is no measured experiment yet, and there are athletes who stopped or did not start.', refs: [metricRef('inactive', `${stopped.length} stopped`), metricRef('never', `${never.length} not started`)] })

  return out
}
