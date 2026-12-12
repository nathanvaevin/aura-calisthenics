/**
 * An experiment: a change tried on purpose, with one measurement taken before it and the same one after. What it can
 * say is that the number moved after the change, never that the change moved it: other things happened in the same
 * weeks, and the groups are small. The wording here keeps to that.
 */
import type { Group, Snapshot } from './types'
import { show } from './types'
import { DAY, shortDay } from './time'
import { measure, metricById } from './metrics'
import type { ExperimentData, Reading } from './items'

export const DEFAULT_DAYS = 28

/** The measurement over the `days` up to `at`. */
export function take(snap: Snapshot, metric: string, group: Group, days: number, at: Date): Reading {
  const from = new Date(at.getTime() - days * DAY)
  return { metric, group, from: from.toISOString(), to: at.toISOString(), takenAt: snap.now.toISOString(), measure: measure(metric, snap, { from, to: at }, group) }
}

/** The starting measurement: the period just before now. */
export const baselineOf = (snap: Snapshot, d: ExperimentData): Reading => take(snap, d.metric ?? 'active', d.target ?? 'all', d.days ?? DEFAULT_DAYS, snap.now)

/** When the period after the start is over, and how many days are still to go. */
export function dueOf(d: ExperimentData, now: Date): { at: Date; daysLeft: number } | null {
  if (!d.startedAt) return null
  const at = new Date(new Date(d.startedAt).getTime() + (d.days ?? DEFAULT_DAYS) * DAY)
  return { at, daysLeft: Math.max(0, Math.ceil((at.getTime() - now.getTime()) / DAY)) }
}

/** The result: the same measurement over the period since the start, as far as it has run. */
export function resultOf(snap: Snapshot, d: ExperimentData): Reading | null {
  if (!d.startedAt) return null
  const start = new Date(d.startedAt), days = d.days ?? DEFAULT_DAYS
  const end = new Date(Math.min(start.getTime() + days * DAY, snap.now.getTime()))
  return { metric: d.metric ?? 'active', group: d.target ?? 'all', from: start.toISOString(), to: end.toISOString(), takenAt: snap.now.toISOString(), measure: measure(d.metric ?? 'active', snap, { from: start, to: end }, d.target ?? 'all') }
}

export interface Comparison {
  before: string; after: string; diff: number | null
  /** One plain sentence on what the two readings show. */
  says: string
  /** What to keep in mind before reading anything into it. */
  cautions: string[]
}

export function compare(d: ExperimentData, now: Date): Comparison | null {
  const b = d.baseline, r = d.result
  if (!b || !r) return null
  const def = metricById[b.metric]
  if (!def) return null
  const unit = def.unit, diff = b.measure.value !== null && r.measure.value !== null ? r.measure.value - b.measure.value : null
  const cautions: string[] = ['The number changed after the change was made. That does not show the change caused it: other things happened in the same weeks.']
  const full = (new Date(r.to).getTime() - new Date(r.from).getTime()) / DAY
  if (full < (d.days ?? DEFAULT_DAYS) - 0.5) cautions.push(`The period after is ${Math.round(full)} days, not the ${d.days ?? DEFAULT_DAYS} days of the period before. They are not the same length, so counts cannot be compared directly.`)
  if (Math.max(b.measure.n, r.measure.n) < 10) cautions.push(`It rests on few (${b.measure.n} before, ${r.measure.n} after). With so few, a difference can be chance.`)
  if (def.basis !== 'measured') cautions.push('This measurement includes self-reported results.')
  void now
  // A period after of under a day has nothing in it yet: a comparison would read as a collapse.
  if (full < 1) return { before: `${show(b.measure.value, unit)} (${shortDay(new Date(b.from))} – ${shortDay(new Date(b.to))})`, after: 'not yet', diff: null, says: 'The period after has not run for a day yet. There is nothing to compare.', cautions: [`Measure again when the ${d.days ?? DEFAULT_DAYS} days after the change are over.`] }
  const moved = diff === null ? 'cannot be compared: one of the two readings has no value' : Math.abs(diff) < 0.05 ? 'did not change' : `${diff > 0 ? 'went up' : 'went down'} by ${show(Math.abs(diff), unit === 'percent' ? 'points' : unit)}${unit === 'percent' ? ' percentage points' : ''}`
  return {
    before: `${show(b.measure.value, unit)} (${shortDay(new Date(b.from))} – ${shortDay(new Date(b.to))})`,
    after: `${show(r.measure.value, unit)} (${shortDay(new Date(r.from))} – ${shortDay(new Date(r.to))})`,
    diff,
    says: `${def.name} ${moved}.`,
    cautions,
  }
}
