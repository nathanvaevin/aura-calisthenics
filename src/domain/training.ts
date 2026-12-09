import type { BlockKind, Course, CoursePlan, CourseSession, CourseWeek, DisciplineId, Evidence, Workout, WorkoutBlock } from './types'
import { disciplineById, exerciseById, skillById, stepAt } from './catalog'
import { makeBlock, pathTo, skillStatuses, trainingFor, workingLevel, type SkillStatuses } from './scoring/skills'

type PlanItem =
  | { kind: BlockKind; progressionId: string; sets?: number }
  | { kind: BlockKind; exerciseId: string; sets?: number; target?: number }

export interface WorkoutTemplate {
  id: string
  title: string
  focus: DisciplineId | 'full'
  summary: string
  minutes: number
  plan: PlanItem[]
}

const ladder = (kind: BlockKind, progressionId: string, sets?: number): PlanItem => ({ kind, progressionId, sets })
const fixed = (kind: BlockKind, exerciseId: string, sets?: number, target?: number): PlanItem => ({
  kind,
  exerciseId,
  sets,
  target,
})

// ── The warm-up of a handstand session ───────────────────────────────────
//
// Every session with handstand work opens with the body and the wrists (the
// owner's decision, 2026-11-27): one round, simply completed, shown with the
// wrist preparation's movement. Where a session already opens with wrist
// preparation, that is what it becomes; otherwise it is put first. A course a
// coach has already written keeps what they wrote.

export const HANDSTAND_WARMUP = {
  title: 'Warm-up: body and wrists',
  note: 'Circle every joint from the neck to the ankles, then rock and lift the wrists on all fours. About five minutes.',
} as const

/** Handstand work: a balance on the hands, not the preparation for one. */
const handstandWork = (b: WorkoutBlock) => {
  const ex = exerciseById[b.exerciseId]
  return ex?.discipline === 'handstand' && ex.category !== 'Preparation'
}

/** A session's blocks, opening with the body-and-wrists warm-up when it holds handstand work. */
export function withHandstandWarmup(blocks: WorkoutBlock[], id: string): WorkoutBlock[] {
  if (!blocks.some(handstandWork)) return blocks
  const warmup = { ...HANDSTAND_WARMUP, metric: 'done' as const, sets: 1, target: 1 }
  const at = blocks.findIndex((b) => b.kind === 'warmup' && b.exerciseId === 'wrist-prep')
  if (at >= 0) return blocks.map((b, i) => (i === at ? { ...b, ...warmup } : b))
  const first = makeBlock('warmup', 'wrist-prep', { progressionId: undefined, level: undefined })
  return [{ ...first, id, ...warmup, rest: 20 }, ...blocks]
}

/**
 * Ready-made sessions. Ladder items resolve to the athlete's own working level
 * when the session starts, so the same template suits a beginner and an
 * advanced athlete.
 */
export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'handstand-practice', title: 'Handstand Practice', focus: 'handstand', minutes: 30,
    summary: 'Wrists, line work and balance, finished with overhead strength.',
    plan: [
      fixed('warmup', 'wrist-prep', 2, 10),
      fixed('warmup', 'overhead-wall-reach', 2, 20),
      ladder('skill', 'handstand-line', 5),
      ladder('skill', 'arm-balance', 3),
      ladder('strength', 'overhead-press', 3),
      ladder('strength', 'anti-extension', 3),
    ],
  },
  {
    id: 'pull-strength', title: 'Pull Strength', focus: 'pull', minutes: 35,
    summary: 'Vertical and horizontal pulling with straight-arm work.',
    plan: [
      fixed('warmup', 'dead-hang', 2, 20),
      fixed('warmup', 'scap-pull', 2, 8),
      ladder('strength', 'pullup', 4),
      ladder('strength', 'row', 3),
      ladder('skill', 'front-lever', 4),
      ladder('strength', 'hanging-raise', 3),
    ],
  },
  {
    id: 'push-strength', title: 'Push Strength', focus: 'push', minutes: 35,
    summary: 'Push-ups, dips and overhead pressing.',
    plan: [
      fixed('warmup', 'wrist-prep', 2, 10),
      fixed('warmup', 'scap-pushup', 2, 10),
      ladder('strength', 'pushup', 4),
      ladder('strength', 'dip', 3),
      ladder('strength', 'overhead-press', 3),
      ladder('skill', 'planche', 4),
    ],
  },
  {
    id: 'core-line', title: 'Core Line', focus: 'core', minutes: 20,
    summary: 'Hollow tension, hanging raises and compression.',
    plan: [
      fixed('warmup', 'dead-bug', 2, 10),
      ladder('strength', 'anti-extension', 4),
      ladder('strength', 'hanging-raise', 3),
      ladder('skill', 'l-sit', 4),
      fixed('strength', 'side-plank', 2, 30),
      fixed('cooldown', 'arch-hold', 2, 30),
    ],
  },
  {
    id: 'legs-hips', title: 'Legs & Hips', focus: 'legs', minutes: 30,
    summary: 'Single-leg strength and posterior chain.',
    plan: [
      fixed('warmup', 'hip-90-90', 2, 10),
      fixed('warmup', 'worlds-greatest-stretch', 2, 5),
      ladder('strength', 'single-leg-squat', 4),
      ladder('strength', 'hamstring', 3),
      fixed('strength', 'calf-raise', 3, 15),
      fixed('cooldown', 'deep-squat-hold', 2, 60),
    ],
  },
  {
    id: 'mobility-reset', title: 'Mobility Reset', focus: 'mobility', minutes: 20,
    summary: 'Hips, hamstrings and shoulders. Easy enough for a rest day.',
    plan: [
      fixed('warmup', 'cat-cow', 2, 10),
      fixed('warmup', 'worlds-greatest-stretch', 2, 5),
      ladder('mobility', 'straddle', 3),
      ladder('mobility', 'pike-fold', 3),
      ladder('mobility', 'front-split', 2),
      ladder('mobility', 'bridge', 3),
    ],
  },
  {
    id: 'full-body', title: 'Full Body Foundations', focus: 'full', minutes: 40,
    summary: 'One push, one pull, legs and core. A balanced default.',
    plan: [
      fixed('warmup', 'wrist-prep', 1, 10),
      fixed('warmup', 'cat-cow', 1, 10),
      ladder('strength', 'pushup', 3),
      ladder('strength', 'pullup', 3),
      ladder('strength', 'single-leg-squat', 3),
      ladder('strength', 'row', 3),
      ladder('strength', 'anti-extension', 3),
    ],
  },
]

export const templateById: Record<string, WorkoutTemplate> = Object.fromEntries(
  WORKOUT_TEMPLATES.map((t) => [t.id, t]),
)

/** Resolve a template into concrete blocks at this athlete's working levels. */
export function buildWorkout(template: WorkoutTemplate, evidence: Evidence[]): Workout {
  const blocks: WorkoutBlock[] = template.plan.map((item, i) => {
    const id = `${template.id}-${i}`
    if ('progressionId' in item) {
      const level = workingLevel(item.progressionId, evidence)
      const step = stepAt(item.progressionId, level)!
      const block = makeBlock(item.kind, step.exerciseId, { progressionId: item.progressionId, level })
      return { ...block, id, sets: item.sets ?? block.sets }
    }
    const block = makeBlock(item.kind, item.exerciseId, { progressionId: undefined, level: undefined })
    return { ...block, id, sets: item.sets ?? block.sets, target: item.target ?? block.target }
  })
  return { id: template.id, title: template.title, focus: template.focus, summary: template.summary, minutes: template.minutes, blocks: withHandstandWarmup(blocks, `${template.id}-warmup`) }
}

// ── The first week of a course ───────────────────────────────────────────
//
// A course that opens with an assessment used to give its first week nothing
// to train. These are that week's sessions: short, the whole body, every
// ladder at the level the athlete's own results put them on. They are worked
// out for each athlete when the course is shown, not written into the course,
// so they follow the assessment as soon as it is done and need nothing saved.
// A coach who writes sessions into that week replaces them.

export const STARTER_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'starter-a', title: 'First session', focus: 'full', minutes: 25,
    summary: 'Push, pull, legs and trunk, each at your level.',
    plan: [
      fixed('warmup', 'wrist-prep', 1, 10),
      fixed('warmup', 'cat-cow', 1, 10),
      ladder('strength', 'pushup', 3),
      ladder('strength', 'row', 3),
      ladder('strength', 'single-leg-squat', 3),
      ladder('strength', 'anti-extension', 3),
      fixed('cooldown', 'deep-squat-hold', 2, 30),
    ],
  },
  {
    id: 'starter-b', title: 'Second session', focus: 'full', minutes: 25,
    summary: 'Hanging, the first steps upside down, and the back of the body.',
    plan: [
      fixed('warmup', 'wrist-prep', 1, 10),
      fixed('warmup', 'scap-pull', 2, 6),
      ladder('strength', 'pullup', 3),
      ladder('skill', 'handstand-line', 3),
      ladder('strength', 'dip', 3),
      fixed('strength', 'glute-bridge', 3, 12),
      fixed('cooldown', 'overhead-wall-reach', 2, 20),
    ],
  },
]

/** How far either side of their own level an athlete may move in a starter session. */
const STARTER_SPAN = 1
const STARTER_DAYS = [2, 4]

/** The id of a starter session: the week it belongs to, and which of the two it is. Stable, so a logged session finds it again. */
export const starterId = (weekId: string, i: number) => `${weekId}~start-${'ab'[i] ?? i}`
export const isStarter = (sessionId: string) => sessionId.includes('~start-')

/** The first week's sessions for one athlete, from what they have shown so far. */
export function starterSessions(weekId: string, evidence: Evidence[]): CourseSession[] {
  return STARTER_TEMPLATES.map((template, i) => {
    const built = buildWorkout(template, evidence)
    return {
      id: starterId(weekId, i),
      day: STARTER_DAYS[i] ?? 2 + i * 2,
      title: template.title,
      blocks: built.blocks.map((b) => ({
        ...b,
        id: `${starterId(weekId, i)}-${b.exerciseId}`,
        ...(b.level ? { minLevel: Math.max(1, b.level - STARTER_SPAN), maxLevel: b.level + STARTER_SPAN } : {}),
      })),
    }
  })
}

/**
 * A course as one athlete follows it: where a week is given to the first
 * assessment and the coach wrote no sessions into it, it holds that athlete's
 * starter sessions. Every other week is the course's own, untouched. A course
 * of one's own holds that athlete's own weeks once they have a plan, and
 * nothing to train before.
 */
export function courseFor(course: Course, evidence: Evidence[], plan?: CoursePlan): Course {
  if (course.personal) return plan ? { ...course, weeks: personalWeeks(course.weeks, plan, evidence) } : course
  if (!course.weeks.some((w) => w.kind === 'baseline' && w.sessions.length === 0)) return course
  return { ...course, weeks: course.weeks.map((w) => (w.kind === 'baseline' && w.sessions.length === 0 ? { ...w, sessions: starterSessions(w.id, evidence) } : w)) }
}

const WARMUP: Record<DisciplineId, string[]> = {
  handstand: ['wrist-prep', 'overhead-wall-reach'],
  pull: ['dead-hang', 'scap-pull'],
  push: ['wrist-prep', 'scap-pushup'],
  core: ['dead-bug'],
  legs: ['hip-90-90'],
  mobility: ['cat-cow'],
}

/** A session aimed at the next missing steps toward a goal skill. */
export function buildGoalWorkout(goalId: string, evidence: Evidence[], statuses: SkillStatuses): Workout | null {
  const goal = skillById[goalId]
  if (!goal) return null
  const path = pathTo(goalId, statuses)
  if (path.length === 0) return null

  const frontier = path.filter((s) => statuses[s.id]?.state === 'available').slice(0, 2)
  const targets = frontier.length ? frontier : path.slice(0, 1)

  const seen = new Set<string>()
  const blocks: WorkoutBlock[] = []
  for (const id of WARMUP[goal.discipline]) {
    seen.add(id)
    const ex = exerciseById[id]
    blocks.push({
      ...makeBlock('warmup', id, { progressionId: undefined, level: undefined }),
      id: `goal-w-${id}`,
      sets: 2,
      target: ex.dose.range[0],
    })
  }
  for (const skill of targets) {
    for (const pick of trainingFor(skill, evidence)) {
      if (seen.has(pick.exerciseId)) continue
      seen.add(pick.exerciseId)
      const isTarget = pick.exerciseId === skill.exerciseId
      blocks.push({
        ...makeBlock(isTarget ? 'skill' : 'strength', pick.exerciseId, {
          progressionId: pick.progressionId,
          level: pick.level,
        }),
        id: `goal-${pick.exerciseId}`,
        note: pick.reason,
      })
    }
  }

  return {
    id: `goal-${goalId}`,
    title: `Toward ${goal.name}`,
    focus: goal.discipline,
    summary: `Built from what stands between you and ${goal.name}.`,
    minutes: Math.max(15, blocks.length * 6),
    blocks: withHandstandWarmup(blocks, `goal-${goalId}-warmup`).slice(0, 7),
  }
}

// ── A course of one's own ────────────────────────────────────────────────
//
// A course a coach offers to people who train by themselves (alumni of a
// class, say): no calendar and no written sessions. An athlete first sees
// how far they are in the skill tree, then states their goals and what to
// focus on next, and is given ten weeks of their own. Like the first week of
// a course, those weeks are worked out when the course is shown and never
// written into it: every ladder stands at the level the athlete's results
// have reached that day, so the weeks rise with them.
//
// The shape of a week is a proposal for the coach to correct: a session
// toward a goal, a session on an area of focus, and the whole body, with
// the goals and the areas taking turns week by week.

export const PERSONAL_WEEKS = 10
/** Areas to focus on at a time: enough to choose, few enough to mean it. */
export const MAX_FOCUS = 2
const PER_WEEK = { min: 2, max: 4 }
const OWN_DAYS = [0, 2, 4, 5]
/** The ready-made session that trains each area. */
const FOCUS_SESSION: Record<DisciplineId, string> = { handstand: 'handstand-practice', pull: 'pull-strength', push: 'push-strength', core: 'core-line', legs: 'legs-hips', mobility: 'mobility-reset' }
type Slot = 'goal' | 'focus' | 'whole' | 'goal-2'
const SLOTS: Record<number, Slot[]> = { 2: ['goal', 'focus'], 3: ['goal', 'focus', 'whole'], 4: ['goal', 'focus', 'whole', 'goal-2'] }

/** The id of a session of one's own: its week, which start it belongs to, and its place in the week. Stable, so a logged session finds it again. */
export const ownId = (weekId: string, round: number, i: number) => `${weekId}~own-${round}-${i}`
export const isOwn = (sessionId: string) => sessionId.includes('~own-')

/** The plan an athlete starts with: what they stated, as it is now. Starting again counts one further. */
export function planOf(stated: { goals: string[]; focus: DisciplineId[]; weeklyTarget: number }, before?: CoursePlan, now = new Date()): CoursePlan {
  return {
    round: (before?.round ?? 0) + 1,
    startedAt: now.toISOString(),
    goals: stated.goals.filter((g) => skillById[g]).slice(0, 3),
    focus: stated.focus.filter((d) => disciplineById[d]).slice(0, MAX_FOCUS),
    perWeek: Math.max(PER_WEEK.min, Math.min(PER_WEEK.max, Math.round(stated.weeklyTarget) || 3)),
  }
}

/** A plan that can be built from: at least one goal and one area. */
export const canPlan = (goals: string[], focus: DisciplineId[]) => goals.some((g) => skillById[g]) && focus.length > 0

/** One athlete's own weeks of a course: its weeks as written (their names, their order), each holding that athlete's sessions. */
export function personalWeeks(weeks: CourseWeek[], plan: CoursePlan, evidence: Evidence[]): CourseWeek[] {
  const statuses = skillStatuses(evidence)
  const goals = plan.goals.filter((g) => skillById[g])
  const focus = plan.focus.filter((d) => disciplineById[d])
  const slots = SLOTS[Math.max(PER_WEEK.min, Math.min(PER_WEEK.max, plan.perWeek))]
  const areaOf = (n: number): DisciplineId => focus[n % focus.length] ?? (goals.length ? skillById[goals[n % goals.length]].discipline : 'core')
  const area = (d: DisciplineId) => { const w = buildWorkout(templateById[FOCUS_SESSION[d]], evidence); return { title: `${disciplineById[d].name} focus`, blocks: w.blocks } }
  return weeks.map((w, n) => {
    const here = areaOf(n)
    const goalAt = (k: number) => (goals.length ? goals[(n + k) % goals.length] : undefined)
    const toward = (goalId: string | undefined) => {
      const built = goalId ? buildGoalWorkout(goalId, evidence, statuses) : null
      // A goal already reached has nothing between the athlete and it: its area is trained instead.
      return built ? { title: built.title, blocks: built.blocks } : area(goalId ? skillById[goalId].discipline : here)
    }
    const own: CourseSession[] = slots.map((slot, i) => {
      const id = ownId(w.id, plan.round, i)
      const made = slot === 'goal' ? toward(goalAt(0)) : slot === 'goal-2' ? toward(goalAt(1)) : slot === 'focus' ? area(here) : { title: 'Whole body', blocks: buildWorkout(STARTER_TEMPLATES[n % STARTER_TEMPLATES.length], evidence).blocks }
      return {
        id, day: OWN_DAYS[i] ?? i, title: made.title,
        blocks: made.blocks.map((b, j) => ({ ...b, id: `${id}-${j}-${b.exerciseId}`, ...(b.level ? { minLevel: Math.max(1, b.level - STARTER_SPAN), maxLevel: b.level + STARTER_SPAN } : {}) })),
      }
    })
    const goal = goalAt(0)
    const last = n === weeks.length - 1
    return {
      ...w, focus: here,
      objective: w.objective || `${goal ? `Toward ${skillById[goal].name}, with` : 'With'} ${disciplineById[here].name.toLowerCase()} as your focus.${last ? ' Your last week: afterwards, see in the skill tree what moved.' : ''}`,
      sessions: [...w.sessions, ...own],
    }
  })
}

/** Rough session length from sets, targets and rest. */
export function estimateMinutes(blocks: WorkoutBlock[]): number {
  const seconds = blocks.reduce((sum, b) => {
    const ex = exerciseById[b.exerciseId]
    const unit = b.metric ?? ex?.metric
    const work = unit === 'done' ? 180 : unit === 'hold' ? b.target : b.target * 3
    return sum + b.sets * (work + b.rest) + 30
  }, 0)
  return Math.max(5, Math.round(seconds / 60 / 5) * 5)
}
