import { describe, expect, it } from 'vitest'
import { COURSE_TEMPLATES, courseFromTemplate } from '@/data/courseTemplates'
import { courseProgress, courseStanding, nextSession } from '@/data/hooks'
import { exerciseById, progressionById, skillById, stepAt } from './catalog'
import { MAX_FOCUS, PERSONAL_WEEKS, canPlan, courseFor, isOwn, personalWeeks, planOf } from './training'
import type { Course, CoursePlan, Evidence, WorkoutLog } from './types'

const NOW = new Date('2026-12-09T10:00:00.000Z')
const alumni = (): Course => courseFromTemplate('alumni', 'coach', '2026-12-07', { status: 'active' })
const shown = (exerciseId: string, value: number): Evidence => ({ id: `e-${exerciseId}`, athleteId: 'a', exerciseId, value, tier: 'self', source: 'manual', date: '2026-12-08T10:00:00.000Z' })
const stated = (over: Partial<Parameters<typeof planOf>[0]> = {}) => planOf({ goals: ['hs-free-10', 'pull-first'], focus: ['handstand', 'core'], weeklyTarget: 3, ...over }, undefined, NOW)
const done = (course: Course, ids: string[]): WorkoutLog[] => ids.map((sessionId, i) => ({ id: `l${i}`, athleteId: 'a', title: '', source: { type: 'course', courseId: course.id, sessionId }, startedAt: '2026-12-09T17:00:00.000Z', finishedAt: '2026-12-09T17:40:00.000Z', entries: [] }))

describe('a course of one’s own', () => {
  it('is written as ten named, empty weeks, and offered last among the templates', () => {
    const c = alumni()
    expect(c.personal).toBe(true)
    expect(c.format).toBe('online')
    expect(c.weeks).toHaveLength(PERSONAL_WEEKS)
    expect(c.weeks.every((w) => w.sessions.length === 0)).toBe(true)
    expect(COURSE_TEMPLATES[COURSE_TEMPLATES.length - 1].id).toBe('alumni')
    // The courses a coach writes are no such thing.
    for (const t of COURSE_TEMPLATES.slice(0, -1)) expect(courseFromTemplate(t.id, 'coach', '2026-12-07').personal, t.id).toBeUndefined()
  })

  it('holds nothing to train until the athlete has said where they stand and what they want', () => {
    const c = alumni()
    expect(courseFor(c, [])).toBe(c)
    expect(courseStanding(courseFor(c, []), [], 'a').state).toBe('waiting')
    expect(nextSession(courseFor(c, []), [], 'a')).toBeNull()
    expect(canPlan([], ['core'])).toBe(false)
    expect(canPlan(['hs-free-10'], [])).toBe(false)
    expect(canPlan(['no-such-skill'], ['core'])).toBe(false)
    expect(canPlan(['hs-free-10'], ['core'])).toBe(true)
  })

  it('keeps what was stated: up to three goals, two areas, two to four sessions a week', () => {
    const p = planOf({ goals: ['hs-free-10', 'pull-first', 'push-first', 'core-lsit-30', 'gone'], focus: ['handstand', 'core', 'legs'], weeklyTarget: 3 }, undefined, NOW)
    expect(p).toEqual({ round: 1, startedAt: NOW.toISOString(), goals: ['hs-free-10', 'pull-first', 'push-first'], focus: ['handstand', 'core'], perWeek: 3 })
    expect(p.focus).toHaveLength(MAX_FOCUS)
    expect(stated({ weeklyTarget: 1 }).perWeek).toBe(2)
    expect(stated({ weeklyTarget: 7 }).perWeek).toBe(4)
    expect(planOf({ goals: ['hs-free-10'], focus: ['core'], weeklyTarget: 3 }, p, NOW).round).toBe(2)
  })

  it('gives ten weeks of the athlete’s own: a goal, an area and the whole body, taking turns', () => {
    const c = alumni(), plan = stated()
    const mine = courseFor(c, [], plan)
    expect(mine.weeks).toHaveLength(PERSONAL_WEEKS)
    for (const [n, w] of mine.weeks.entries()) {
      expect(w.id).toBe(c.weeks[n].id)
      expect(w.title).toBe(`Week ${n + 1}`)
      expect(w.sessions).toHaveLength(3)
      expect(w.focus).toBe(plan.focus[n % 2])
      expect(w.sessions[0].title).toBe(`Toward ${skillById[plan.goals[n % 2]].name}`)
      expect(w.sessions[2].title).toBe('Whole body')
      expect(w.objective).toContain(skillById[plan.goals[n % 2]].name)
      for (const s of w.sessions) {
        expect(isOwn(s.id)).toBe(true)
        expect(s.blocks.length).toBeGreaterThanOrEqual(3)
        expect(s.blocks.length).toBeLessThanOrEqual(8)
      }
    }
    expect(mine.weeks[PERSONAL_WEEKS - 1].objective).toContain('skill tree')
    // The course as written is untouched: nothing of an athlete's weeks is put into it.
    expect(c.weeks.every((w) => w.sessions.length === 0)).toBe(true)
    expect(stated({ weeklyTarget: 2 }).perWeek).toBe(2)
    expect(courseFor(c, [], stated({ weeklyTarget: 2 })).weeks[0].sessions).toHaveLength(2)
    expect(courseFor(c, [], stated({ weeklyTarget: 4 })).weeks[0].sessions.map((s) => s.title)[3]).toBe(`Toward ${skillById[plan.goals[1]].name}`)
  })

  it('uses exercises from the one library, every ladder block a real rung, and names that never change', () => {
    const c = alumni(), plan = stated()
    const a = courseFor(c, [], plan), b = courseFor(c, [shown('pushup', 25)], plan)
    const ids = a.weeks.flatMap((w) => w.sessions.map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
    // The same weeks whatever the athlete has shown since: a logged session finds its session again.
    expect(b.weeks.flatMap((w) => w.sessions.map((s) => s.id))).toEqual(ids)
    for (const w of a.weeks) for (const s of w.sessions) {
      expect(new Set(s.blocks.map((x) => x.id)).size).toBe(s.blocks.length)
      for (const x of s.blocks) {
        expect(exerciseById[x.exerciseId], x.exerciseId).toBeDefined()
        expect(x.sets).toBeGreaterThan(0)
        expect(x.target).toBeGreaterThan(0)
        if (x.progressionId && x.level) {
          expect(progressionById[x.progressionId], x.progressionId).toBeDefined()
          expect(stepAt(x.progressionId, x.level)?.exerciseId).toBe(x.exerciseId)
          expect(x.minLevel).toBeLessThanOrEqual(x.level)
          expect(x.maxLevel).toBeGreaterThanOrEqual(x.level)
        }
      }
      // A session with handstand work opens with the body and the wrists.
      if (s.blocks.some((x) => exerciseById[x.exerciseId].discipline === 'handstand' && exerciseById[x.exerciseId].category !== 'Preparation')) expect(s.blocks[0].kind).toBe('warmup')
    }
    // Starting again gives new weeks: what was done before stays done, and is not counted again.
    const again = courseFor(c, [], planOf({ goals: plan.goals, focus: plan.focus, weeklyTarget: 3 }, plan, NOW))
    expect(again.weeks.flatMap((w) => w.sessions.map((s) => s.id)).some((id) => ids.includes(id))).toBe(false)
  })

  it('stands at the level the athlete’s results have reached', () => {
    const c = alumni(), plan = stated({ goals: ['push-first'], focus: ['push'] })
    const levels = (evidence: Evidence[]) => courseFor(c, evidence, plan).weeks.flatMap((w) => w.sessions.flatMap((s) => s.blocks.filter((x) => x.progressionId === 'pushup').map((x) => x.level ?? 0)))
    const beginner = levels([]), stronger = levels([shown('pushup', 25)])
    expect(beginner.length).toBeGreaterThan(0)
    expect(Math.max(...stronger)).toBeGreaterThan(Math.max(...beginner))
  })

  it('trains the area of a goal already reached, instead of failing', () => {
    const c = alumni()
    const reached = [shown(skillById['push-first'].exerciseId, 50)]
    const w = personalWeeks(c.weeks, stated({ goals: ['push-first'], focus: ['legs'] }), reached)[0]
    expect(w.sessions).toHaveLength(3)
    expect(w.sessions[0].blocks.length).toBeGreaterThan(0)
  })

  it('goes at the athlete’s pace: the week they are in is the first with something left to do', () => {
    const c = alumni(), plan: CoursePlan = stated()
    const mine = courseFor(c, [], plan)
    const ids = mine.weeks.flatMap((w) => w.sessions.map((s) => s.id))
    expect(courseStanding(mine, [], 'a')).toMatchObject({ state: 'active', weekIndex: 0, total: 10 })
    expect(nextSession(mine, [], 'a')?.session.id).toBe(ids[0])
    // Months later nothing is late: the next session is the next session.
    expect(nextSession(mine, [], 'a', new Date('2027-06-01T10:00:00.000Z'))?.session.id).toBe(ids[0])
    const two = done(c, ids.slice(0, 2))
    expect(courseStanding(mine, two, 'a').weekIndex).toBe(0)
    expect(nextSession(mine, two, 'a')?.session.id).toBe(ids[2])
    const week = done(c, ids.slice(0, 3))
    expect(courseStanding(mine, week, 'a').weekIndex).toBe(1)
    // Done out of order, the one left behind is still next.
    expect(nextSession(mine, done(c, [ids[0], ids[2], ids[3]]), 'a')?.session.id).toBe(ids[1])
    const all = done(c, ids)
    expect(courseStanding(mine, all, 'a').state).toBe('finished')
    expect(nextSession(mine, all, 'a')).toBeNull()
    expect(courseProgress(mine, all, 'a')).toMatchObject({ done: 30, total: 30 })
    // Someone else's sessions are not theirs.
    expect(courseStanding(mine, all, 'b').weekIndex).toBe(0)
  })
})
