/** Weeks and periods for the hub. A week starts on Monday, local time, as the courses do. */
import type { Range } from './types'

export const DAY = 86400000

export function weekStart(d: Date | string): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

/** `2026-12-07`: a day as a key, in local time. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The week a moment falls in. */
export const weekOf = (d: Date | string): Range => { const from = weekStart(d); return { from, to: addDays(from, 7) } }

/** The last `n` whole weeks up to and including the one `now` is in, oldest first. */
export function lastWeeks(n: number, now: Date): Range[] {
  const end = weekStart(now)
  return Array.from({ length: n }, (_, i) => { const from = addDays(end, -7 * (n - 1 - i)); return { from, to: addDays(from, 7) } })
}

export const inRange = (iso: string | undefined | null, r: Range) => { if (!iso) return false; const t = new Date(iso).getTime(); return t >= r.from.getTime() && t < r.to.getTime() }

/** The period of the same length just before this one. */
export const before = (r: Range): Range => ({ from: new Date(r.from.getTime() - (r.to.getTime() - r.from.getTime())), to: r.from })

export const weeksIn = (r: Range) => Math.max((r.to.getTime() - r.from.getTime()) / (7 * DAY), 1 / 7)

export type PresetId = '7d' | '28d' | '90d' | '365d' | 'all'
export const PRESETS: { id: PresetId; label: string; days: number | null }[] = [
  { id: '7d', label: '7 days', days: 7 },
  { id: '28d', label: '4 weeks', days: 28 },
  { id: '90d', label: '3 months', days: 90 },
  { id: '365d', label: '1 year', days: 365 },
  { id: 'all', label: 'All time', days: null },
]

/** A preset as a period ending now. `all` starts where the data starts (`earliest`), or a year back with none. */
export function rangeOf(preset: PresetId, now: Date, earliest?: Date | null): Range {
  const to = new Date(now.getTime() + 1)
  const days = PRESETS.find((p) => p.id === preset)?.days
  if (days) return { from: new Date(now.getTime() - days * DAY), to }
  return { from: earliest ?? new Date(now.getTime() - 365 * DAY), to }
}

export const shortDay = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const rangeLabel = (r: Range) => `${shortDay(r.from)} – ${shortDay(new Date(r.to.getTime() - 1))}`
