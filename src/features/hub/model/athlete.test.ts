import { describe, expect, it } from 'vitest'
import type { AssessmentParticipant, AssessmentSession, Athlete, Course, Enrollment, Evidence, WorkoutLog } from '@/domain/types'
import { allRatings } from '@/domain/scoring/mastery'
import { computeAura } from '@/domain/scoring/aura'
import { ALL_TESTS, profileOf } from '@/domain/assessment'
import { EXERCISES, SKILLS } from '@/domain/catalog'
import { THEMES } from '@/theme/themes'
import type { Snapshot } from './types'
import { TIERS, athleteRow, athleteView, courseLine } from './athlete'

// Thursday 10 December 2026, midday. The week runs Monday 7 to Sunday 13.
const NOW = new Date('2026-12-10T12:00:00')

const athlete = (id: string, more: Partial<Athlete> = {}): Athlete => ({ id, name: id, handle: id, bio: '', roles: ['athlete'], goals: [], joinedAt: '2026-09-01T09:00:00', weeklyTarget: 3, equipment: [], ...more })
const log = (id: string, athleteId: string, finishedAt: string, source: WorkoutLog['source'], more: Partial<WorkoutLog> = {}): WorkoutLog => ({ id, athleteId, title: `Session ${id}`, source, startedAt: finishedAt, finishedAt, entries: [], ...more })

// A skill that needs nothing before it, on an exercise with a curve; and another rated exercise for the estimate.
const skill = SKILLS.find((s) => s.requires.length === 0)!
const other = EXERCISES.find((e) => e.curve && e.id !== skill.exerciseId && e.discipline !== skill.discipline)!
const third = EXERCISES.find((e) => e.curve && e.id !== skill.exerciseId && e.id !== other.id)!
const test = ALL_TESTS.find((t) => t.kind === 'max')!

const course: Course = {
  id: 'c1', coachId: 'coach', title: 'Handstand basics', tagline: '', description: '', focus: 'handstand', format: 'group', status: 'active', startDate: '2026-11-30', milestones: [],
  weeks: [
    { id: 'w1', title: 'Week 1', objective: '', sessions: [{ id: 's0', day: 0, title: 'Mon', blocks: [] }, { id: 's1b', day: 2, title: 'Wed', blocks: [] }] },
    { id: 'w2', title: 'Week 2', objective: '', sessions: [{ id: 's1', day: 2, title: 'Wed', blocks: [] }, { id: 's3', day: 5, title: 'Sat', blocks: [] }] },
  ],
}
const own: Course = { ...course, id: 'c2', title: 'Alumni', personal: true, weeks: [] }
const draft: Course = { ...course, id: 'c3', title: 'Draft', status: 'draft' }

const enrollments: Enrollment[] = [
  { id: 'e1', courseId: 'c1', athleteId: 'a', joinedAt: '2026-12-01T10:00:00', status: 'active' },
  { id: 'e2', courseId: 'c2', athleteId: 'a', joinedAt: '2026-12-01T10:00:00', status: 'paused' },
  { id: 'e3', courseId: 'c3', athleteId: 'a', joinedAt: '2026-12-01T10:00:00', status: 'active' },
]

const evidence: Evidence[] = [
  { id: 'v1', athleteId: 'a', exerciseId: other.id, value: 999, tier: 'estimated', source: 'onboarding', date: '2026-09-01T09:00:00' },
  { id: 'v2', athleteId: 'a', exerciseId: third.id, value: 3, tier: 'self', source: 'manual', date: '2026-11-10T09:00:00' },
  { id: 'v3', athleteId: 'a', exerciseId: skill.exerciseId, value: skill.threshold, tier: 'coach', source: 'assessment', date: '2026-12-02T09:00:00', verifiedBy: 'coach' },
]

const baseline: AssessmentSession = { id: 'as1', protocol: 'baseline-2', title: 'Baseline', kind: 'baseline', groupName: 'G', coachId: 'coach', coachName: 'Coach', stations: ['handstand', 'pull', 'push', 'core', 'legs', 'mobility'], status: 'finalised', origin: 'local', createdAt: '2026-11-01T09:00:00', stationMinutes: 8 }
const retest: AssessmentSession = { ...baseline, id: 'as2', title: 'Retest', kind: 'retest', baselineId: 'as1', createdAt: '2026-12-05T09:00:00' }
const participants: AssessmentParticipant[] = [
  { id: 'p1', sessionId: 'as1', athleteId: 'a', name: 'a', joinedAt: '2026-11-01T09:00:00', via: 'self', sharing: 'coach', results: { [test.id]: { value: 4, tier: 'observed', at: '2026-11-01T09:30:00' } }, skipped: [], flags: [], submittedAt: '2026-11-01T10:00:00' },
  { id: 'p2', sessionId: 'as2', athleteId: 'a', name: 'a', joinedAt: '2026-12-05T09:00:00', via: 'self', sharing: 'coach', results: { [test.id]: { value: 9, tier: 'coach', at: '2026-12-05T09:30:00' }, zzz: { value: 0, tier: 'self', at: '2026-12-05T09:40:00', skipped: true } }, skipped: [], flags: [] },
  { id: 'p3', sessionId: 'as1', name: 'someone else', joinedAt: '2026-11-01T09:00:00', via: 'coach', sharing: 'coach', results: {}, skipped: [], flags: [] },
]

const snap: Snapshot = {
  now: NOW, sample: false, meId: 'coach',
  athletes: [
    athlete('a', { goals: [skill.id, 'no-such-skill'], style: { theme: 'dark', character: 'female', forms: {}, finishes: {}, intensity: 50, muscles: true, steps: {} } }),
    athlete('b'),
    athlete('c'),
  ],
  logs: [
    log('l1', 'a', '2026-12-09T18:00:00', { type: 'course', courseId: 'c1', sessionId: 's1' }, { rpe: 7, note: 'Felt strong', entries: [{ blockId: 'b', kind: 'skill', assignedExerciseId: 'x', assignedTarget: 5, exerciseId: 'x', target: 5, rest: 60, sets: [{ value: 5, done: true, exerciseId: 'x' }, { value: 5, done: true, exerciseId: 'x' }, { value: 0, done: false, exerciseId: 'x' }] }] }),
    log('l2', 'a', '2026-12-01T18:00:00', { type: 'library', workoutId: 'w' }),
    log('l3', 'a', '2026-11-10T18:00:00', { type: 'goal', skillId: skill.id }),
    log('l4', 'a', '2026-09-01T18:00:00', { type: 'library', workoutId: 'w' }),
    log('l5', 'b', '2026-11-01T18:00:00', { type: 'library', workoutId: 'w' }),
  ],
  evidence, courses: [course, own, draft], enrollments,
  assessments: [baseline, retest], participants,
  feedback: [{ id: 'f1', logId: 'l1', coachId: 'coach', athleteId: 'a', text: 'Good line.', date: '2026-12-09T20:00:00' }],
}
const [A, B, C] = snap.athletes

describe('one athlete in the list', () => {
  it('counts sessions by hand: the last one, four weeks, a week over eight weeks', () => {
    const r = athleteRow(snap, A)
    expect(r.last).toBe('2026-12-09T18:00:00')
    expect(r.daysAway).toBe(0)
    expect(r.sessions28).toBe(2) // 9 Dec and 1 Dec; 10 Nov is 30 days back
    expect(r.perWeek).toBeCloseTo(3 / 8) // 9 Dec, 1 Dec, 10 Nov; 1 Sep is older than eight weeks
    expect(r.state).toBe('active')
  })

  it('someone who trained before and not for two weeks has stopped', () => {
    const r = athleteRow(snap, B)
    expect(r.state).toBe('stopped')
    expect(r.daysAway).toBe(38) // 1 Nov 18:00 to 10 Dec 12:00: 38 whole days
    expect(r.sessions28).toBe(0)
    expect(r.perWeek).toBeCloseTo(1 / 8)
  })

  it('someone with nothing has not started, and has no figures rather than zeros', () => {
    const r = athleteRow(snap, C)
    expect(r.state).toBe('not started')
    expect(r.last).toBeNull()
    expect(r.daysAway).toBeNull()
    expect(r.perWeek).toBeNull()
    expect(r.aura).toBeNull()
    expect(r.auraStatus).toBe('unrated')
    expect(r.theme).toBeNull()
    expect(r.courses).toEqual([])
    expect(r.skills).toBe(0)
    expect(TIERS.every((t) => r.tiers[t] === 0)).toBe(true)
  })

  it('lists the courses that are not drafts, with the state of each enrolment', () => {
    expect(athleteRow(snap, A).courses).toEqual([{ id: 'c1', title: 'Handstand basics', status: 'active' }, { id: 'c2', title: 'Alumni', status: 'paused' }])
  })

  it('keeps the evidence tiers apart, and an estimate out of the Aura', () => {
    const r = athleteRow(snap, A)
    expect(r.tiers).toEqual({ estimated: 1, self: 1, observed: 0, coach: 1, video: 0 })
    const real = evidence.filter((e) => e.tier !== 'estimated')
    expect(r.aura).toBe(computeAura(allRatings(real)).aura)
    expect(r.aura).not.toBe(computeAura(allRatings(evidence)).aura)
    expect(r.anyVerified).toBe(true)
    expect(r.skills).toBeGreaterThanOrEqual(1)
    expect(r.theme).toEqual({ id: 'dark', name: THEMES.dark.name })
  })
})

describe('one athlete in full', () => {
  const v = athleteView(snap, A)

  it('gives sessions week by week for twelve weeks, the running week last', () => {
    expect(v.weeks).toHaveLength(12)
    expect(v.weeks.at(-1)!.sessions).toBe(1) // 9 Dec
    expect(v.weeks.at(-2)!.sessions).toBe(1) // 1 Dec
    expect(v.weeks.at(-5)!.sessions).toBe(1) // 10 Nov, the week of 9 Nov
    expect(v.weeks.reduce((n, w) => n + w.sessions, 0)).toBe(3) // 1 Sep is before the twelve weeks
  })

  it('gives the training history newest first, with where each session came from', () => {
    expect(v.history.map((h) => h.id)).toEqual(['l1', 'l2', 'l3', 'l4'])
    expect(v.history[0]).toMatchObject({ source: 'course', from: 'Handstand basics', rpe: 7, note: 'Felt strong', sets: 2 })
    expect(v.history[1]).toMatchObject({ source: 'library', from: 'Library workout' })
    expect(v.history[2].source).toBe('goal')
    expect(v.history[2].from).toContain(skill.name)
    expect(v.history[1].rpe).toBeUndefined()
  })

  it('counts a written course by the days that have come since they joined', () => {
    const line = v.courseLines.find((c) => c.course.id === 'c1')!
    // Mon 30 Nov was before they joined; Wed 2 Dec and Wed 9 Dec have come; Sat 12 Dec has not.
    expect(line).toMatchObject({ personal: false, planned: 2, done: 1, total: 4 })
  })

  it('a course of one’s own has no calendar: nothing is planned for a day', () => {
    const line = courseLine(snap, 'a', own, enrollments[1])
    expect(line).toMatchObject({ personal: true, planned: null, done: 0, total: 0 })
    expect(line.plan).toBeUndefined()
    expect(v.courseLines.map((c) => c.course.id)).toEqual(['c1', 'c2']) // the draft is not shown
  })

  it('keeps every result under its own tier, and estimates out of the records', () => {
    expect(v.results.estimated.map((e) => e.id)).toEqual(['v1'])
    expect(v.results.self.map((e) => e.id)).toEqual(['v2'])
    expect(v.results.coach.map((e) => e.id)).toEqual(['v3'])
    expect(v.results.observed).toEqual([])
    expect(v.results.video).toEqual([])
    expect(v.records.some((r) => r.exerciseId === other.id)).toBe(false)
    expect(v.records.find((r) => r.exerciseId === skill.exerciseId)?.tier).toBe('coach')
  })

  it('names the skill reached, when, and how it is known', () => {
    expect(v.reached.find((s) => s.skillId === skill.id)).toMatchObject({ name: skill.name, at: '2026-12-02T09:00:00', tier: 'coach' })
    expect(v.goals).toEqual([{ skillId: skill.id, name: skill.name, state: 'mastered', progress: 1 }]) // a goal that is no skill is left out
  })

  it('gives the ratings with the verified reading beside them', () => {
    const r = v.ratings.find((x) => x.discipline === skill.discipline)!
    expect(r.rating).toBeGreaterThan(0)
    expect(r.verified).toBeGreaterThan(0)
    expect(r.share.coach).toBeGreaterThan(0)
    expect(r.share.estimated).toBe(0)
  })

  it('gives the Aura over time from the results there were by then', () => {
    expect(v.auraSeries).toHaveLength(12)
    expect(v.auraSeries[0].aura).toBeNull() // before any result
    expect(v.auraSeries.at(-1)!.aura).toBe(v.aura)
  })

  it('gives the assessments newest first, a retest against its baseline', () => {
    expect(v.assessments.map((a) => a.session.id)).toEqual(['as2', 'as1'])
    const [re, base] = v.assessments
    expect(base).toMatchObject({ handedIn: true, results: 1, byTier: { self: 0, observed: 1, coach: 0 }, baseline: null, change: null })
    expect(re).toMatchObject({ handedIn: false, results: 1, byTier: { self: 0, observed: 0, coach: 1 } }) // the skipped test is not a result
    expect(re.baseline?.id).toBe('as1')
    const a1 = profileOf(participants[0].results, baseline.stations).aura, a2 = profileOf(participants[1].results, retest.stations).aura
    if (a1 > 0 && a2 > 0) expect(re.change).toBe(a2 - a1)
    else expect(re.change).toBeNull()
  })

  it('gives the coach’s feedback and the look in words', () => {
    expect(v.feedback.map((f) => f.text)).toEqual(['Good line.'])
    expect(v.look).toEqual({ theme: THEMES.dark.name, character: 'Female character', form: null, finish: null })
    expect(athleteView(snap, C).look).toBeNull()
  })
})
