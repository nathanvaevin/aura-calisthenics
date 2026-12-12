import { describe, expect, it } from 'vitest'
import type { AssessmentParticipant, AssessmentSession, Athlete, Course, CoursePlan, Enrollment, Evidence, EvidenceTier, Feedback, WorkoutLog, WorkoutSource } from '@/domain/types'
import { EXERCISES, SKILLS } from '@/domain/catalog'
import { allRatings } from '@/domain/scoring/mastery'
import { computeAura } from '@/domain/scoring/aura'
import { courseFor, ownId } from '@/domain/training'
import { METRICS, athletesIn, attendanceOf, auraAt, byCourse, change, completionOf, earliest, inactiveAt, lastSessions, liveCourses, measure, metricById, neverTrained, preferences, sessionsIn, skillsReached, weekly } from './metrics'
import { before, weeksIn } from './time'
import type { Range, Snapshot } from './types'

/**
 * A small world worked out by hand. Today is Wednesday 16 December 2026, noon. The period looked at is the seven
 * days up to now (9 Dec noon – 16 Dec noon); the one before it is 2 Dec noon – 9 Dec noon.
 *
 *   Ana  a1  in the written course since 25 Nov; trains every week
 *   Ben  a2  joined 10 Dec, in the written course since then
 *   Cy   a3  in the written course; one session on 30 Nov and nothing since
 *   Di   a4  in the course of her own, with a plan
 *   Eli  a5  never trained; a paused enrolment and one in a draft
 */
const at = (month: number, day: number, hour = 18) => new Date(2026, month - 1, day, hour).toISOString()
const NOW = new Date(2026, 11, 16, 12)
const R7: Range = { from: new Date(2026, 11, 9, 12), to: new Date(NOW.getTime() + 1) }

/** A skill that is the only one on its exercise, with a rating already one short of its threshold. */
const S = SKILLS.find((s) => s.threshold >= 3 && SKILLS.filter((o) => o.exerciseId === s.exerciseId).length === 1
  && computeAura(allRatings([{ id: 'x', athleteId: 'x', exerciseId: s.exerciseId, value: s.threshold - 1, tier: 'self', source: 'manual', date: at(11, 20) }])).rated > 0)!
/** An exercise that moves no rating and is no skill: a result on it is a result and nothing more. */
const PLAIN = EXERCISES.find((e) => !e.curve && !SKILLS.some((s) => s.exerciseId === e.id))!

const athlete = (id: string, name: string, joinedAt: string, style?: Athlete['style']): Athlete => ({ id, name, handle: name.toLowerCase(), bio: '', roles: ['athlete'], goals: [], joinedAt, weeklyTarget: 3, equipment: [], ...(style ? { style } : {}) })
const look = (theme: 'dark' | 'power', character?: 'male' | 'female') => ({ theme, ...(character ? { character } : {}), forms: {}, finishes: {}, intensity: 60, muscles: true }) as NonNullable<Athlete['style']>
const session = (id: string, day: number) => ({ id, day, title: id, blocks: [] })
const log = (id: string, athleteId: string, finishedAt: string, source: WorkoutSource): WorkoutLog => ({ id, athleteId, title: id, source, startedAt: finishedAt, finishedAt, entries: [] })
const inCourse = (courseId: string, sessionId: string): WorkoutSource => ({ type: 'course', courseId, sessionId })
const ev = (id: string, athleteId: string, exerciseId: string, value: number, tier: EvidenceTier, date: string): Evidence => ({ id, athleteId, exerciseId, value, tier, source: tier === 'estimated' ? 'onboarding' : 'manual', date })

// The written course starts on Monday 30 November: sessions on Mondays and Wednesdays, and one on Friday 18 Dec.
const C1: Course = {
  id: 'c1', coachId: 'me', title: 'Handstand', tagline: '', description: '', focus: 'handstand', format: 'group', status: 'active', startDate: '2026-11-30', milestones: [],
  weeks: [
    { id: 'w1', title: 'Week 1', objective: '', sessions: [session('s1', 0), session('s2', 2)] },
    { id: 'w2', title: 'Week 2', objective: '', sessions: [session('s3', 0), session('s4', 2)] },
    { id: 'w3', title: 'Week 3', objective: '', sessions: [session('s5', 0), session('s6', 2), session('s7', 4)] },
  ],
}
const C2: Course = { id: 'c2', coachId: 'me', title: 'Alumni', tagline: '', description: '', focus: 'full', format: 'online', status: 'active', startDate: '2026-11-30', personal: true, milestones: [], weeks: [{ id: 'pw1', title: 'Week 1', objective: '', sessions: [] }, { id: 'pw2', title: 'Week 2', objective: '', sessions: [] }] }
const C3: Course = { ...C1, id: 'c3', title: 'Draft', status: 'draft' }
const PLAN: CoursePlan = { round: 1, startedAt: at(12, 1), goals: [S.id], focus: ['core'], perWeek: 3 }

const enrol = (id: string, courseId: string, athleteId: string, joinedAt: string, status: Enrollment['status'] = 'active', plan?: CoursePlan): Enrollment => ({ id, courseId, athleteId, joinedAt, status, ...(plan ? { plan } : {}) })

const EVIDENCE: Evidence[] = [
  ev('e0', 'a1', S.exerciseId, S.threshold - 1, 'self', at(11, 20)),
  ev('e1', 'a1', S.exerciseId, S.threshold * 2, 'estimated', at(11, 1)), // an estimate: never a result, never a skill
  ev('e2', 'a1', PLAIN.id, 5, 'self', at(12, 10)),
  ev('e3', 'a1', S.exerciseId, S.threshold, 'coach', at(12, 14)), // the skill, reached in the period
  ev('e4', 'a2', PLAIN.id, 5, 'observed', at(12, 14)),
  ev('e5', 'a3', PLAIN.id, 5, 'self', at(11, 30)),
  ev('e6', 'a4', PLAIN.id, 5, 'self', at(12, 12)),
  ev('e7', 'a2', S.exerciseId, S.threshold * 2, 'estimated', at(12, 10)),
]

const ASSESSMENT = (id: string, createdAt: string): AssessmentSession => ({ id, protocol: 'baseline-2', title: id, kind: 'baseline', groupName: 'Group', coachId: 'me', coachName: 'Coach', stations: ['pull'], status: 'open', origin: 'local', createdAt, stationMinutes: 8 })
const part = (id: string, sessionId: string, athleteId: string | undefined, submittedAt?: string): AssessmentParticipant => ({ id, sessionId, ...(athleteId ? { athleteId } : {}), name: id, joinedAt: at(12, 12), via: 'self', sharing: 'coach', results: {}, skipped: [], flags: [], ...(submittedAt ? { submittedAt } : {}) })

const SNAP: Snapshot = {
  now: NOW, sample: false, meId: 'me',
  athletes: [
    athlete('a1', 'Ana', at(11, 1), look('dark', 'female')),
    athlete('a2', 'Ben', at(12, 10), look('power', 'male')),
    athlete('a3', 'Cy', at(10, 1), look('dark')),
    athlete('a4', 'Di', at(10, 1)),
    athlete('a5', 'Eli', at(12, 1)),
  ],
  logs: [
    log('l1', 'a1', at(11, 30), inCourse('c1', 's1')),
    log('l2', 'a1', at(12, 2), inCourse('c1', 's2')),
    log('l3', 'a1', at(12, 7), inCourse('c1', 's3')),
    log('l4', 'a1', at(12, 14), inCourse('c1', 's5')),
    log('l5', 'a1', at(12, 15), { type: 'library', workoutId: 'any' }),
    log('l6', 'a2', at(12, 14), inCourse('c1', 's5')),
    log('l7', 'a3', at(11, 30), inCourse('c1', 's1')),
    log('l8', 'a4', at(12, 1), { type: 'goal', skillId: S.id }),
    log('l9', 'a4', at(12, 12), { type: 'goal', skillId: S.id }),
    log('l10', 'a4', at(12, 13), inCourse('c2', ownId('pw1', 1, 0))),
  ],
  evidence: EVIDENCE,
  courses: [C1, C2, C3],
  enrollments: [
    enrol('n1', 'c1', 'a1', at(11, 25)),
    enrol('n2', 'c1', 'a2', at(12, 10)),
    enrol('n3', 'c1', 'a3', at(11, 25)),
    enrol('n4', 'c2', 'a4', at(12, 1), 'active', PLAN),
    enrol('n5', 'c2', 'a5', at(12, 1), 'paused'),
    enrol('n6', 'c3', 'a5', at(12, 1)),
  ],
  assessments: [ASSESSMENT('as0', at(11, 1)), ASSESSMENT('as1', at(12, 12))],
  participants: [part('p0', 'as0', 'a3'), part('p1', 'as1', 'a1', at(12, 12)), part('p2', 'as1', 'a2'), part('p3', 'as1', undefined, at(12, 12))],
  feedback: [
    { id: 'f1', logId: 'l4', coachId: 'me', athleteId: 'a1', text: 'Good line.', date: at(12, 15) },
    { id: 'f2', logId: 'l7', coachId: 'me', athleteId: 'a3', text: 'Welcome.', date: at(12, 1) },
  ] satisfies Feedback[],
}

const EMPTY: Snapshot = { now: NOW, sample: false, meId: 'me', athletes: [], logs: [], evidence: [], courses: [], enrollments: [], assessments: [], participants: [], feedback: [] }
const m = (id: string, group: 'all' | `course:${string}` = 'all', range = R7) => measure(id, SNAP, range, group)

describe('the hub’s measurements, on a world worked out by hand', () => {
  it('the catalogue has what the sample needs', () => {
    expect(S).toBeDefined()
    expect(PLAIN).toBeDefined()
  })

  it('athletes: everyone held, or everyone enrolled in a course', () => {
    expect(m('athletes')).toMatchObject({ value: 5, n: 5 })
    expect(m('athletes', 'course:c1').value).toBe(3)
    expect(athletesIn(SNAP, 'course:c2').map((a) => a.id)).toEqual(['a4', 'a5'])
  })

  it('new: a profile made in the period', () => {
    expect(m('new').value).toBe(1) // Ben, 10 Dec
    expect(m('new', 'all', before(R7)).value).toBe(0)
  })

  it('active and its share: a finished session in the period', () => {
    expect(m('active')).toMatchObject({ value: 3, of: 5 }) // Ana, Ben, Di
    expect(m('activeShare')).toMatchObject({ value: 60, n: 3, of: 5 })
    expect(m('active', 'course:c1')).toMatchObject({ value: 2, of: 3 })
  })

  it('sessions: every kind of finished session, also outside the course', () => {
    expect(m('sessions').value).toBe(5) // l4 l5 l6 l9 l10
    expect(sessionsIn(SNAP, 'course:c1', R7).map((l) => l.id)).toEqual(['l4', 'l5', 'l6'])
  })

  it('sessions a week for each active athlete', () => {
    const r = m('perWeek')
    expect(r.n).toBe(3)
    expect(r.value).toBeCloseTo(5 / 3 / weeksIn(R7), 6)
    expect(r.value).toBeCloseTo(1.667, 2)
  })

  it('return rate: of those who trained the period before, who trained again', () => {
    expect(m('returning')).toMatchObject({ value: 100, n: 1, of: 1 }) // only Ana trained 2–9 Dec, and she trained again
    // The week of 30 Nov: Ana, Cy and Di trained. Of them only Ana trained in the week of 7 Dec… and Di (12, 13 Dec).
    const w1: Range = { from: new Date(2026, 10, 30), to: new Date(2026, 11, 7) }, w2: Range = { from: new Date(2026, 11, 7), to: new Date(2026, 11, 14) }
    expect(before(w2)).toEqual(w1)
    expect(measure('returning', SNAP, w2, 'all')).toMatchObject({ n: 2, of: 3 })
    expect(measure('returning', SNAP, w2, 'all').value).toBeCloseTo(66.67, 1)
  })

  it('stopped training: trained before, and not for fourteen days', () => {
    expect(m('inactive')).toMatchObject({ value: 1, of: 5 })
    const away = inactiveAt(SNAP, 'all', NOW)
    expect(away.map((x) => [x.athlete.id, x.daysAway])).toEqual([['a3', 15]])
    expect(inactiveAt(SNAP, 'all', new Date(2026, 11, 1))).toEqual([]) // on 1 Dec Cy had trained the day before
    expect(inactiveAt(SNAP, 'all', NOW, 3).map((x) => x.athlete.id)).toEqual(['a3']) // Di trained on the 13th: 2 days
    expect(inactiveAt(SNAP, 'all', NOW, 2).map((x) => x.athlete.id)).toEqual(['a3', 'a4'])
    expect(inactiveAt(SNAP, 'course:c2', NOW)).toEqual([])
  })

  it('not started: no finished session at all', () => {
    expect(m('never')).toMatchObject({ value: 1, of: 5 })
    expect(neverTrained(SNAP, 'all').map((a) => a.id)).toEqual(['a5'])
    expect(lastSessions(SNAP).get('a1')).toBe(at(12, 15))
  })

  it('in a course: an active enrolment in a course that is not a draft', () => {
    expect(m('enrolled')).toMatchObject({ value: 4, of: 5 }) // Eli: paused in one, and the other is a draft
    expect(liveCourses(SNAP).map((c) => c.id)).toEqual(['c1', 'c2'])
  })

  it('attendance: course sessions done of those planned, written courses only', () => {
    // In the period the written course planned Monday 14 and Wednesday 16 Dec, for Ana, Ben and Cy: six. Ana and Ben did Monday.
    expect(attendanceOf(SNAP, R7, 'all')).toEqual({ planned: 6, done: 2, courses: 1 })
    expect(m('attendance').value).toBeCloseTo(33.33, 1)
    expect(m('attendance')).toMatchObject({ n: 2, of: 6 })
    // The course of one's own has no calendar: nothing is planned, so there is no figure.
    expect(m('attendance', 'course:c2').value).toBeNull()
    // The period before: Wednesday 2 Dec (s2, at midnight) falls before noon and is out; Monday 7 and Wednesday 9 are in.
    // Ben had not joined. Ana and Cy: four planned, Ana did Monday.
    expect(attendanceOf(SNAP, before(R7), 'all')).toEqual({ planned: 4, done: 1, courses: 1 })
  })

  it('completion: sessions done of the sessions a course holds for each athlete, averaged', () => {
    const own = courseFor(C2, EVIDENCE.filter((e) => e.athleteId === 'a4'), PLAN).weeks.flatMap((w) => w.sessions)
    expect(own.length).toBeGreaterThan(0)
    expect(own.some((s) => s.id === ownId('pw1', 1, 0))).toBe(true)
    // Ana 4 of 7, Ben 1 of 7, Cy 1 of 7; Di 1 of her own sessions; Eli has no plan, so no sessions and no share.
    const ratios = [4 / 7, 1 / 7, 1 / 7, 1 / own.length]
    expect(completionOf(SNAP, 'all').ratios).toEqual(ratios)
    expect(m('completion').value).toBeCloseTo((100 * ratios.reduce((a, b) => a + b, 0)) / 4, 6)
    expect(m('completion').n).toBe(4)
    expect(m('completion', 'course:c1').value).toBeCloseTo((100 * (6 / 7)) / 3, 6)
  })

  it('assessment completion: handed in, of those who joined an assessment made in the period', () => {
    expect(m('assessed')).toMatchObject({ n: 2, of: 3 })
    expect(m('assessed').value).toBeCloseTo(66.67, 1)
    expect(m('assessed', 'course:c1')).toMatchObject({ value: 50, n: 1, of: 2 }) // the guest is in no course
  })

  it('results and the share a coach saw: estimates are not results', () => {
    expect(m('results').value).toBe(4) // e2 e3 e4 e6; e7 is an estimate
    expect(m('verified')).toMatchObject({ value: 50, n: 2, of: 4 }) // one verified, one observed
  })

  it('skills reached: the standard first met in the period, never from an estimate', () => {
    expect(skillsReached(SNAP, R7, 'all')).toEqual([{ athleteId: 'a1', skillId: S.id, at: at(12, 14) }])
    expect(m('skills').value).toBe(1)
    expect(m('skills', 'all', before(R7)).value).toBe(0)
  })

  it('change in Aura: end minus start, for those rated at both', () => {
    const mine = (upTo: Date) => EVIDENCE.filter((e) => e.athleteId === 'a1' && e.tier !== 'estimated' && new Date(e.date) < upTo)
    const start = computeAura(allRatings(mine(R7.from))).aura, end = computeAura(allRatings(mine(NOW))).aura
    expect(end).toBeGreaterThan(start)
    expect(auraAt(SNAP, 'a1', R7.from)).toBe(start)
    expect(auraAt(SNAP, 'a2', NOW)).toBeNull() // only an estimate, and a result that moves no rating
    expect(m('aura')).toMatchObject({ n: 1 })
    expect(m('aura').value).toBeCloseTo(end - start, 6)
  })

  it('coach feedback written in the period', () => {
    expect(m('feedback').value).toBe(1)
  })

  it('every measurement is tested here and says how it is calculated', () => {
    expect(METRICS.map((x) => x.id).sort()).toEqual(['active', 'activeShare', 'assessed', 'athletes', 'attendance', 'aura', 'completion', 'enrolled', 'feedback', 'inactive', 'never', 'new', 'perWeek', 'results', 'returning', 'sessions', 'skills', 'verified'])
    for (const x of METRICS) expect(x.how.length, x.id).toBeGreaterThan(20)
    expect(measure('nonsense', SNAP, R7).value).toBeNull()
  })

  it('week by week: the last weeks, oldest first, the running week last', () => {
    const w = weekly('sessions', SNAP, 3)
    expect(w.map((x) => x.range.from.getDate())).toEqual([30, 7, 14])
    expect(w.map((x) => x.measure.value)).toEqual([4, 3, 3]) // l1 l2 l7 l8 · l3 l9 l10 · l4 l5 l6
    expect(weekly('active', SNAP, 3).map((x) => x.measure.value)).toEqual([3, 2, 2])
  })

  it('course by course: drafts left out', () => {
    expect(byCourse('athletes', SNAP, R7).map((x) => [x.course.id, x.measure.value])).toEqual([['c1', 3], ['c2', 2]])
    expect(byCourse('sessions', SNAP, R7).map((x) => x.measure.value)).toEqual([3, 2])
  })

  it('against the period before', () => {
    expect(change('sessions', SNAP, R7)).toMatchObject({ now: { value: 5 }, was: { value: 2 }, diff: 3 }) // before: l2, l3
    expect(change('returning', EMPTY, R7).diff).toBeNull()
  })

  it('where "all time" starts', () => {
    expect(earliest(SNAP)).toEqual(new Date(at(10, 1)))
    expect(earliest(EMPTY)).toBeNull()
  })

  it('the look athletes chose, counted; no choice is not a choice', () => {
    const p = preferences(SNAP)
    expect([p.chosen, p.of]).toEqual([3, 5])
    expect(p.themes.map((t) => [t.id, t.count])).toEqual([['dark', 2], ['power', 1]])
    expect(p.universes.map((t) => [t.id, t.count])).toEqual([['aura', 2], ['power', 1]])
    expect(p.characters.map((t) => [t.id, t.count]).sort()).toEqual([['female', 1], ['male', 1]])
    expect(preferences(SNAP, 'course:c2')).toMatchObject({ chosen: 0, of: 2, themes: [] })
  })

  it('with nothing to calculate from, a share or a rate is no value with a reason, never zero', () => {
    for (const id of ['activeShare', 'perWeek', 'returning', 'attendance', 'completion', 'assessed', 'verified', 'aura']) {
      const r = measure(id, EMPTY, R7)
      expect(r.value, id).toBeNull()
      expect(r.note, id).toBeTruthy()
    }
    // A count of nothing is nought: that is a fact, not a gap.
    for (const id of ['athletes', 'new', 'active', 'sessions', 'inactive', 'never', 'enrolled', 'results', 'skills', 'feedback']) expect(metricById[id].compute(EMPTY, R7, 'all').value, id).toBe(0)
  })
})
