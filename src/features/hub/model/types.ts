/**
 * The Management & Intelligence Hub (the owner's fifth and sixth briefs of the Master Pack, 2026-12-12): the one place
 * where the platform is looked at, managed and improved. This file is what every part of it shares.
 *
 * Rules of the hub:
 *   - It reads. Athletes' training, results and courses are never written from here; the hub's own records
 *     (campaigns, projects, tasks, experiments, decisions, insights) are the only thing it writes.
 *   - A number is calculated from stored data or it is not shown: a measure that cannot be worked out is `null`,
 *     never a guess. Every measure says how it is calculated.
 *   - What is known in different ways stays apart on screen: measured, self-reported, estimated, research, a
 *     pattern, a hypothesis (also one from AI), a recommended action (`Basis`).
 *   - Research answers stay apart from training. They are joined to an athlete only where that person said which
 *     account is theirs (`research_contacts.athlete_id`).
 *   - Nothing under `src/domain/scoring` reads the hub.
 */
import type { AssessmentParticipant, AssessmentSession, Athlete, Course, Enrollment, Evidence, Feedback, WorkoutLog } from '@/domain/types'

/** Everything the hub calculates from, as this device holds it: the owner's athletes, their training and results. */
export interface Snapshot {
  now: Date
  /** The sample world is loaded: none of it is anyone's real data, and every screen says so. */
  sample: boolean
  meId: string | null
  /** Everyone this device holds except the owner: as a coach, the people in their courses and assessments. */
  athletes: Athlete[]
  /** Finished sessions only, of those athletes. */
  logs: WorkoutLog[]
  evidence: Evidence[]
  courses: Course[]
  enrollments: Enrollment[]
  assessments: AssessmentSession[]
  participants: AssessmentParticipant[]
  feedback: Feedback[]
}

/** A period: from (inclusive) to (exclusive). */
export interface Range { from: Date; to: Date }

/** Whose numbers: everyone, or the athletes of one course. `all` or `course:<id>`. */
export type Group = 'all' | `course:${string}`

/**
 * How something is known. Shown beside every number, finding and recommendation, and never merged.
 *   measured   – counted from what the app stored (a session finished, a result verified by a coach)
 *   self       – the athlete's own word (a logged attempt, a stated goal, a chosen theme)
 *   estimated  – worked out from the welcome questions; never mastery
 *   research   – what a participant answered in a research experience
 *   pattern    – something seen across measured data; says nothing about its cause
 *   hypothesis – a possible explanation, to be tested; also everything an AI proposes
 *   action     – a recommended next step, with the evidence it rests on
 */
export type Basis = 'measured' | 'self' | 'estimated' | 'research' | 'pattern' | 'hypothesis' | 'action'

export const BASIS: Record<Basis, { label: string; line: string }> = {
  measured: { label: 'Measured', line: 'Counted from what the app stored.' },
  self: { label: 'Self-reported', line: 'The athlete’s own word.' },
  estimated: { label: 'Estimated', line: 'Worked out from the welcome questions. Not a result.' },
  research: { label: 'Research', line: 'What participants answered.' },
  pattern: { label: 'Pattern', line: 'Seen across the data. It does not say why.' },
  hypothesis: { label: 'Hypothesis', line: 'A possible explanation. Not tested.' },
  action: { label: 'Recommended', line: 'A next step, with the evidence it rests on.' },
}

/** Where a statement comes from: what a finding, an insight or an experiment points at, so it can be opened. */
export interface Ref {
  type: 'metric' | 'athlete' | 'course' | 'assessment' | 'response' | 'question' | 'world' | 'item' | 'study'
  id: string
  /** What it was called when the reference was made. */
  label: string
  /** The figure or the words it showed then, kept so the reference still means something later. */
  value?: string
  at?: string
}

/** One measurement: a value, or `null` when it cannot be worked out, and what it was worked out from. */
export interface Measure {
  value: number | null
  /** How many things it was worked out from (athletes, sessions, participants). */
  n: number
  /** The whole it is a share of, when it is a share. */
  of?: number
  /** Why there is no value, or what to keep in mind. */
  note?: string
}

export type Unit = 'count' | 'percent' | 'perWeek' | 'points' | 'days'

export interface MetricDef {
  id: string
  name: string
  unit: Unit
  basis: Basis
  /** How it is calculated, in one or two plain sentences. Shown wherever the number is. */
  how: string
  /** Whether a higher value is the better one; `null` when neither is. */
  upGood: boolean | null
  compute: (snap: Snapshot, range: Range, group: Group) => Measure
}

/** A number as it is shown: 12, 64%, 1.8 a week, +3.2. `–` when there is none. */
export function show(value: number | null, unit: Unit, signed = false): string {
  if (value === null || !Number.isFinite(value)) return '–'
  const sign = signed && value > 0 ? '+' : ''
  if (unit === 'percent') return `${sign}${Math.round(value)}%`
  if (unit === 'count' || unit === 'days') return `${sign}${Math.round(value).toLocaleString('en-US')}`
  const r = Math.round(value * 10) / 10
  return `${sign}${r.toLocaleString('en-US', { minimumFractionDigits: unit === 'perWeek' ? 1 : 0, maximumFractionDigits: 1 })}`
}
