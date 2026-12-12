/**
 * The hub's measurements. Each one is a pure function of what the device holds, says how it is calculated, and gives
 * `null` when it cannot be worked out. Activity is activity: none of these is a measure of motivation or of how
 * someone feels, and none is read by the scoring.
 */
import type { Athlete, Course, WorkoutLog } from '@/domain/types'
import { allRatings } from '@/domain/scoring/mastery'
import { computeAura } from '@/domain/scoring/aura'
import { skillStatuses } from '@/domain/scoring/skills'
import { courseFor } from '@/domain/training'
import { THEMES, isThemeId } from '@/theme/themes'
import { sessionDate } from '@/data/seed'
import type { Group, Measure, MetricDef, Range, Snapshot } from './types'
import { DAY, before, inRange, lastWeeks, weeksIn } from './time'

// ── Who and what ─────────────────────────────────────────────────────────

/** The athletes a group is about. A course's group is everyone enrolled in it, whatever the state of the enrolment. */
export function athletesIn(snap: Snapshot, group: Group): Athlete[] {
  if (group === 'all') return snap.athletes
  const id = group.slice(7)
  const ids = new Set(snap.enrollments.filter((e) => e.courseId === id).map((e) => e.athleteId))
  return snap.athletes.filter((a) => ids.has(a.id))
}

const idsOf = (snap: Snapshot, group: Group) => new Set(athletesIn(snap, group).map((a) => a.id))

/** Finished sessions of a group's athletes: in a course or on their own. */
export const sessionsIn = (snap: Snapshot, group: Group, range?: Range): WorkoutLog[] => {
  const ids = idsOf(snap, group)
  return snap.logs.filter((l) => ids.has(l.athleteId) && (!range || inRange(l.finishedAt, range)))
}

const activeIds = (snap: Snapshot, group: Group, range: Range) => new Set(sessionsIn(snap, group, range).map((l) => l.athleteId))

/** When each athlete last finished a session. */
export function lastSessions(snap: Snapshot): Map<string, string> {
  const last = new Map<string, string>()
  for (const l of snap.logs) if (l.finishedAt && (last.get(l.athleteId) ?? '') < l.finishedAt) last.set(l.athleteId, l.finishedAt)
  return last
}

export const INACTIVE_DAYS = 14

/** Athletes who have trained before and not in the `days` before `at`, longest away first. */
export function inactiveAt(snap: Snapshot, group: Group, at: Date, days = INACTIVE_DAYS): { athlete: Athlete; last: string; daysAway: number }[] {
  const upTo = snap.logs.filter((l) => l.finishedAt && new Date(l.finishedAt) < at)
  const last = lastSessions({ ...snap, logs: upTo })
  return athletesIn(snap, group)
    .flatMap((athlete) => {
      const l = last.get(athlete.id)
      if (!l) return []
      const daysAway = Math.floor((at.getTime() - new Date(l).getTime()) / DAY)
      return daysAway >= days ? [{ athlete, last: l, daysAway }] : []
    })
    .sort((a, b) => b.daysAway - a.daysAway)
}

/** Athletes with no finished session at all. */
export const neverTrained = (snap: Snapshot, group: Group) => { const seen = new Set(snap.logs.map((l) => l.athleteId)); return athletesIn(snap, group).filter((a) => !seen.has(a.id)) }

/** The earliest moment anything in the snapshot happened: where "all time" starts. */
export function earliest(snap: Snapshot): Date | null {
  const all = [...snap.athletes.map((a) => a.joinedAt), ...snap.logs.map((l) => l.finishedAt), ...snap.evidence.map((e) => e.date)].filter(Boolean) as string[]
  return all.length ? new Date(all.reduce((a, b) => (a < b ? a : b))) : null
}

// ── Courses ──────────────────────────────────────────────────────────────

/** Courses that are not drafts: the ones athletes can be in. */
export const liveCourses = (snap: Snapshot): Course[] => snap.courses.filter((c) => c.status !== 'draft')

export const groupOf = (course: Course): Group => `course:${course.id}`

/**
 * Sessions a written course planned in a period, and how many of them were done, for the athletes enrolled. A
 * session counts as planned for an athlete from the day they joined, once its day has come. A course of one's own
 * has no calendar and plans nothing for a day: it is left out.
 */
export function attendanceOf(snap: Snapshot, range: Range, group: Group): { planned: number; done: number; courses: number } {
  const ids = idsOf(snap, group)
  let planned = 0, done = 0, courses = 0
  const doneKey = new Set(snap.logs.filter((l) => l.source.type === 'course').map((l) => `${l.athleteId}|${(l.source as { sessionId: string }).sessionId}`))
  for (const course of liveCourses(snap)) {
    if (course.personal) continue
    if (group !== 'all' && groupOf(course) !== group) continue
    let any = false
    for (const e of snap.enrollments.filter((e) => e.courseId === course.id && ids.has(e.athleteId))) {
      course.weeks.forEach((w, wi) => w.sessions.forEach((s) => {
        const date = sessionDate(course, wi, s.day)
        if (date < range.from || date >= range.to || date > snap.now || date.getTime() < new Date(e.joinedAt).getTime() - DAY) return
        planned++; any = true
        if (doneKey.has(`${e.athleteId}|${s.id}`)) done++
      }))
    }
    if (any) courses++
  }
  return { planned, done, courses }
}

/** How much of a course each enrolled athlete has done so far: sessions done of the sessions it holds for them. */
export function completionOf(snap: Snapshot, group: Group): { ratios: number[]; courses: number } {
  const ids = idsOf(snap, group)
  const ratios: number[] = []
  let courses = 0
  for (const course of liveCourses(snap)) {
    if (group !== 'all' && groupOf(course) !== group) continue
    let any = false
    for (const e of snap.enrollments.filter((e) => e.courseId === course.id && ids.has(e.athleteId))) {
      const own = course.personal ? courseFor(course, snap.evidence.filter((x) => x.athleteId === e.athleteId), e.plan) : course
      const sessions = own.weeks.flatMap((w) => w.sessions)
      if (!sessions.length) continue
      const done = sessions.filter((s) => snap.logs.some((l) => l.athleteId === e.athleteId && l.source.type === 'course' && l.source.sessionId === s.id)).length
      ratios.push(done / sessions.length); any = true
    }
    if (any) courses++
  }
  return { ratios, courses }
}

// ── Progress ─────────────────────────────────────────────────────────────

/** Results an athlete actually produced: everything except what was estimated from the welcome questions. */
const real = (snap: Snapshot, ids: Set<string>) => snap.evidence.filter((e) => ids.has(e.athleteId) && e.tier !== 'estimated')

/** An athlete's Aura from the results they had by a moment, or `null` with nothing rated then. */
export function auraAt(snap: Snapshot, athleteId: string, at: Date): number | null {
  const evidence = snap.evidence.filter((e) => e.athleteId === athleteId && e.tier !== 'estimated' && new Date(e.date) < at)
  if (!evidence.length) return null
  const aura = computeAura(allRatings(evidence))
  return aura.rated > 0 ? aura.aura : null
}

/** Skills first reached in a period, per athlete. */
export function skillsReached(snap: Snapshot, range: Range, group: Group): { athleteId: string; skillId: string; at: string }[] {
  const out: { athleteId: string; skillId: string; at: string }[] = []
  for (const a of athletesIn(snap, group)) {
    const statuses = skillStatuses(snap.evidence.filter((e) => e.athleteId === a.id && e.tier !== 'estimated'))
    for (const [skillId, s] of Object.entries(statuses)) if (s.state === 'mastered' && !s.implied && inRange(s.achievedAt, range)) out.push({ athleteId: a.id, skillId, at: s.achievedAt! })
  }
  return out
}

// ── The measurements ─────────────────────────────────────────────────────

const share = (part: number, whole: number, note = 'Nothing to take a share of in this period.'): Measure => (whole > 0 ? { value: (100 * part) / whole, n: part, of: whole } : { value: null, n: 0, of: 0, note })

export const METRICS: MetricDef[] = [
  {
    id: 'athletes', name: 'Athletes', unit: 'count', basis: 'measured', upGood: true,
    how: 'The athletes this device holds for you: everyone enrolled in your courses or taking part in your assessments. For one course: everyone enrolled in it. Not every account on the platform (see Registered accounts).',
    compute: (s, _r, g) => { const n = athletesIn(s, g).length; return { value: n, n } },
  },
  {
    id: 'new', name: 'New athletes', unit: 'count', basis: 'measured', upGood: true,
    how: 'Athletes whose profile was made in the period.',
    compute: (s, r, g) => { const n = athletesIn(s, g).filter((a) => inRange(a.joinedAt, r)).length; return { value: n, n } },
  },
  {
    id: 'active', name: 'Active athletes', unit: 'count', basis: 'measured', upGood: true,
    how: 'Athletes who finished at least one session in the app in the period. Training that was not recorded in the app is not seen.',
    compute: (s, r, g) => { const n = activeIds(s, g, r).size; return { value: n, n, of: athletesIn(s, g).length } },
  },
  {
    id: 'activeShare', name: 'Share active', unit: 'percent', basis: 'measured', upGood: true,
    how: 'Active athletes divided by all athletes in the group.',
    compute: (s, r, g) => share(activeIds(s, g, r).size, athletesIn(s, g).length, 'No athletes in this group.'),
  },
  {
    id: 'sessions', name: 'Sessions finished', unit: 'count', basis: 'measured', upGood: true,
    how: 'Sessions finished in the app in the period: course sessions, library workouts and goal sessions together.',
    compute: (s, r, g) => { const n = sessionsIn(s, g, r).length; return { value: n, n } },
  },
  {
    id: 'perWeek', name: 'Sessions a week, per active athlete', unit: 'perWeek', basis: 'measured', upGood: true,
    how: 'Sessions finished in the period, divided by the athletes who finished at least one, divided by the number of weeks in the period.',
    compute: (s, r, g) => { const logs = sessionsIn(s, g, r), who = new Set(logs.map((l) => l.athleteId)).size; return who ? { value: logs.length / who / weeksIn(r), n: who } : { value: null, n: 0, note: 'Nobody finished a session in this period.' } },
  },
  {
    id: 'returning', name: 'Return rate', unit: 'percent', basis: 'measured', upGood: true,
    how: 'Of the athletes who finished a session in the period of the same length just before, the share who finished one in this period too.',
    compute: (s, r, g) => { const was = activeIds(s, g, before(r)), now = activeIds(s, g, r); return share([...was].filter((id) => now.has(id)).length, was.size, 'Nobody trained in the period before, so there is nobody to return.') },
  },
  {
    id: 'inactive', name: 'Stopped training', unit: 'count', basis: 'measured', upGood: false,
    how: `Athletes who have finished a session before, and none in the ${INACTIVE_DAYS} days up to the end of the period. It says they stopped recording, not why.`,
    compute: (s, r, g) => { const n = inactiveAt(s, g, r.to > s.now ? s.now : r.to).length; return { value: n, n, of: athletesIn(s, g).length } },
  },
  {
    id: 'never', name: 'Not started', unit: 'count', basis: 'measured', upGood: false,
    how: 'Athletes with no finished session at all.',
    compute: (s, _r, g) => { const n = neverTrained(s, g).length; return { value: n, n, of: athletesIn(s, g).length } },
  },
  {
    id: 'enrolled', name: 'In a course', unit: 'count', basis: 'measured', upGood: true,
    how: 'Athletes with an active enrolment in a course that is not a draft.',
    compute: (s, _r, g) => { const live = new Set(liveCourses(s).map((c) => c.id)), ids = idsOf(s, g); const n = new Set(s.enrollments.filter((e) => e.status === 'active' && live.has(e.courseId) && ids.has(e.athleteId)).map((e) => e.athleteId)).size; return { value: n, n, of: ids.size } },
  },
  {
    id: 'attendance', name: 'Course attendance', unit: 'percent', basis: 'measured', upGood: true,
    how: 'Course sessions done, divided by the course sessions planned in the period for the athletes enrolled. A session is planned from the day an athlete joined, once its day has come. Courses of one’s own have no calendar and are left out.',
    compute: (s, r, g) => { const a = attendanceOf(s, r, g); return share(a.done, a.planned, 'No written course planned a session in this period.') },
  },
  {
    id: 'completion', name: 'Course completion so far', unit: 'percent', basis: 'measured', upGood: true,
    how: 'For each enrolment: sessions done of the sessions the course holds for that athlete. The figure is the average over enrolments, to date. It does not depend on the period.',
    compute: (s, _r, g) => { const { ratios } = completionOf(s, g); return ratios.length ? { value: (100 * ratios.reduce((a, b) => a + b, 0)) / ratios.length, n: ratios.length } : { value: null, n: 0, note: 'No enrolment in a course with sessions.' } },
  },
  {
    id: 'assessed', name: 'Assessment completion', unit: 'percent', basis: 'measured', upGood: true,
    how: 'Of the people who joined an assessment made in the period, the share who handed in their results.',
    compute: (s, r, g) => {
      const ids = idsOf(s, g), sessions = new Set(s.assessments.filter((a) => inRange(a.createdAt, r)).map((a) => a.id))
      const part = s.participants.filter((p) => sessions.has(p.sessionId) && (g === 'all' || (p.athleteId && ids.has(p.athleteId))))
      return share(part.filter((p) => p.submittedAt).length, part.length, 'No assessment was made in this period.')
    },
  },
  {
    id: 'results', name: 'Results recorded', unit: 'count', basis: 'measured', upGood: true,
    how: 'Results recorded in the period: logged attempts, workout records and assessment results. Estimates from the welcome questions are not results and are left out.',
    compute: (s, r, g) => { const n = real(s, idsOf(s, g)).filter((e) => inRange(e.date, r)).length; return { value: n, n } },
  },
  {
    id: 'verified', name: 'Share of results seen by a coach', unit: 'percent', basis: 'measured', upGood: true,
    how: 'Of the results recorded in the period, the share a coach observed or verified, or that were verified from video. The rest is the athlete’s own word.',
    compute: (s, r, g) => { const ev = real(s, idsOf(s, g)).filter((e) => inRange(e.date, r)); return share(ev.filter((e) => e.tier !== 'self').length, ev.length, 'No results were recorded in this period.') },
  },
  {
    id: 'skills', name: 'Skills reached', unit: 'count', basis: 'self', upGood: true,
    how: 'Skills whose standard was first met in the period, by any kind of result, self-reported ones included. Skills counted only because a harder one was shown are left out.',
    compute: (s, r, g) => { const n = skillsReached(s, r, g).length; return { value: n, n } },
  },
  {
    id: 'aura', name: 'Change in Aura', unit: 'points', basis: 'self', upGood: true,
    how: 'For athletes with a rating at the start and at the end of the period: their Aura at the end minus their Aura at the start, averaged. It rests on every kind of result, self-reported ones included; estimates are left out.',
    compute: (s, r, g) => {
      const end = r.to > s.now ? s.now : r.to
      const diffs = athletesIn(s, g).flatMap((a) => { const a0 = auraAt(s, a.id, r.from), a1 = auraAt(s, a.id, end); return a0 !== null && a1 !== null ? [a1 - a0] : [] })
      return diffs.length ? { value: diffs.reduce((a, b) => a + b, 0) / diffs.length, n: diffs.length } : { value: null, n: 0, note: 'Nobody had a rating at both the start and the end of this period.' }
    },
  },
  {
    id: 'feedback', name: 'Coach feedback given', unit: 'count', basis: 'measured', upGood: true,
    how: 'Notes a coach wrote on a finished session in the period.',
    compute: (s, r, g) => { const ids = idsOf(s, g); const n = s.feedback.filter((f) => ids.has(f.athleteId) && inRange(f.date, r)).length; return { value: n, n } },
  },
]

export const metricById: Record<string, MetricDef> = Object.fromEntries(METRICS.map((m) => [m.id, m]))

export const measure = (id: string, snap: Snapshot, range: Range, group: Group = 'all'): Measure => metricById[id]?.compute(snap, range, group) ?? { value: null, n: 0, note: 'Unknown measurement.' }

/** A measurement week by week: the last `weeks` weeks, oldest first. The week still running is the last one. */
export const weekly = (id: string, snap: Snapshot, weeks = 12, group: Group = 'all'): { range: Range; measure: Measure }[] =>
  lastWeeks(weeks, snap.now).map((range) => ({ range, measure: measure(id, snap, range, group) }))

/** A measurement for each course that is not a draft, to compare them. Small groups differ by chance: `n` is given. */
export const byCourse = (id: string, snap: Snapshot, range: Range): { course: Course; measure: Measure }[] =>
  liveCourses(snap).map((course) => ({ course, measure: measure(id, snap, range, groupOf(course)) }))

/** This period against the one before it. `null` when either is missing. */
export function change(id: string, snap: Snapshot, range: Range, group: Group = 'all'): { now: Measure; was: Measure; diff: number | null } {
  const now = measure(id, snap, range, group), was = measure(id, snap, before(range), group)
  return { now, was, diff: now.value !== null && was.value !== null ? now.value - was.value : null }
}

// ── What athletes chose ──────────────────────────────────────────────────

export interface Tally { id: string; label: string; count: number }
const tally = (ids: string[], label: (id: string) => string): Tally[] => {
  const m = new Map<string, number>()
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1)
  return [...m].map(([id, count]) => ({ id, label: label(id), count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

/**
 * The look athletes chose, counted. A choice is a choice: it is the athlete's own word (self-reported), and someone
 * who never opened Personalize has the look the app starts with, counted apart as "not chosen".
 */
export function preferences(snap: Snapshot, group: Group = 'all'): { themes: Tally[]; universes: Tally[]; characters: Tally[]; chosen: number; of: number } {
  const all = athletesIn(snap, group), styled = all.filter((a) => a.style && isThemeId(a.style.theme))
  return {
    themes: tally(styled.map((a) => a.style!.theme), (id) => THEMES[id as keyof typeof THEMES]?.name ?? id),
    universes: tally(styled.map((a) => THEMES[a.style!.theme].universe), (id) => id.charAt(0).toUpperCase() + id.slice(1)),
    characters: tally(styled.flatMap((a) => (a.style!.character ? [a.style!.character as string] : [])), (id) => (id === 'female' ? 'Female character' : id === 'male' ? 'Male character' : id)),
    chosen: styled.length, of: all.length,
  }
}
