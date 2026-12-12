/**
 * One athlete, as the hub shows them: a row for the list and the whole view for their page. Pure functions of the
 * snapshot. A coach reads: nothing here changes anything of the athlete's.
 *
 * What is known in different ways stays apart: a result keeps its evidence tier (estimated, self, observed, coach,
 * video are never added together), and an estimate from the welcome questions is never a result. Where someone
 * trains is not part of this view.
 */
import type { AssessmentParticipant, AssessmentSession, Athlete, Course, CoursePlan, DisciplineId, Enrollment, Evidence, EvidenceTier, Feedback, ResultTier, WorkoutLog } from '@/domain/types'
import { allRatings, personalRecords, type PersonalRecord, type RatingStatus } from '@/domain/scoring/mastery'
import { computeAura } from '@/domain/scoring/aura'
import { skillStatuses, type SkillState } from '@/domain/scoring/skills'
import { courseFor } from '@/domain/training'
import { profileOf } from '@/domain/assessment'
import { DISCIPLINE_IDS, skillById } from '@/domain/catalog'
import { THEMES, formOf, finishOf, isThemeId } from '@/theme/themes'
import { sessionDate } from '@/data/seed'
import type { Range, Snapshot } from './types'
import { DAY, inRange, lastWeeks } from './time'
import { INACTIVE_DAYS, auraAt } from './metrics'

export type AthleteState = 'active' | 'stopped' | 'not started'
export const STATE_LABEL: Record<AthleteState, string> = { active: 'Active', stopped: 'Stopped', 'not started': 'Not started' }

/** Every tier, in the order of how much each is worth as proof. Counted apart, always. */
export const TIERS: EvidenceTier[] = ['estimated', 'self', 'observed', 'coach', 'video']
const noTiers = (): Record<EvidenceTier, number> => ({ estimated: 0, self: 0, observed: 0, coach: 0, video: 0 })

export interface AthleteRow {
  athlete: Athlete
  /** Courses that are not drafts, with the state of the enrolment. */
  courses: { id: string; title: string; status: Enrollment['status'] }[]
  /** When they last finished a session; `null` when they never have. */
  last: string | null
  daysAway: number | null
  /** Sessions finished in the last 28 days. */
  sessions28: number
  /** Sessions a week over the last 8 weeks; `null` for someone who has never finished one. */
  perWeek: number | null
  state: AthleteState
  /** Aura from the results they have (estimates left out); `null` with nothing rated. */
  aura: number | null
  /** How the scoring describes what that Aura rests on. */
  auraStatus: RatingStatus
  /** Some of it rests on a result a coach verified, or one verified from video. */
  anyVerified: boolean
  /** Skills whose standard they met themselves (not ones counted only because a harder one was shown). */
  skills: number
  /** How many results of each kind there are. Estimates are counted here and nowhere else. */
  tiers: Record<EvidenceTier, number>
  /** The theme they chose, or `null` when they never chose one. */
  theme: { id: string; name: string } | null
}

const realOf = (snap: Snapshot, id: string) => snap.evidence.filter((e) => e.athleteId === id && e.tier !== 'estimated')
const logsOf = (snap: Snapshot, id: string) => snap.logs.filter((l) => l.athleteId === id && l.finishedAt).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!))

export function athleteRow(snap: Snapshot, athlete: Athlete): AthleteRow {
  const logs = logsOf(snap, athlete.id), real = realOf(snap, athlete.id), now = snap.now.getTime()
  const last = logs[0]?.finishedAt ?? null
  const daysAway = last ? Math.floor((now - new Date(last).getTime()) / DAY) : null
  const within = (days: number) => logs.filter((l) => { const t = new Date(l.finishedAt!).getTime(); return t <= now && t > now - days * DAY }).length
  const ratings = allRatings(real), aura = computeAura(ratings)
  const statuses = skillStatuses(real)
  const tiers = noTiers()
  for (const e of snap.evidence) if (e.athleteId === athlete.id) tiers[e.tier]++
  const byId = new Map(snap.courses.map((c) => [c.id, c]))
  const style = athlete.style
  return {
    athlete,
    courses: snap.enrollments.filter((e) => e.athleteId === athlete.id).flatMap((e) => { const c = byId.get(e.courseId); return c && c.status !== 'draft' ? [{ id: c.id, title: c.title, status: e.status }] : [] }),
    last, daysAway,
    sessions28: within(28),
    perWeek: logs.length ? within(56) / 8 : null,
    state: daysAway === null ? 'not started' : daysAway >= INACTIVE_DAYS ? 'stopped' : 'active',
    aura: aura.rated > 0 ? aura.aura : null,
    auraStatus: aura.status,
    anyVerified: DISCIPLINE_IDS.some((d) => ratings[d].slots.some((s) => s.tier === 'coach' || s.tier === 'video')),
    skills: Object.values(statuses).filter((s) => s.state === 'mastered' && !s.implied).length,
    tiers,
    theme: style && isThemeId(style.theme) ? { id: style.theme, name: THEMES[style.theme].name } : null,
  }
}

export const athleteRows = (snap: Snapshot, athletes: Athlete[] = snap.athletes) => athletes.map((a) => athleteRow(snap, a))

// ── The whole view ───────────────────────────────────────────────────────

export interface SessionLine { id: string; title: string; at: string; source: 'course' | 'library' | 'goal'; from: string; rpe?: number; note?: string; sets: number }

export interface CourseLine {
  course: Course
  enrollment: Enrollment
  /** A course of one's own: no calendar, so nothing is planned for a day. */
  personal: boolean
  /** Sessions done, of the ones whose day has come (written course) or of all it holds for them (own course). */
  done: number
  /** Sessions whose day has come since they joined. `null` in a course of one's own. */
  planned: number | null
  /** Sessions the course holds for this athlete in all. */
  total: number
  /** What they stated when their own weeks were built. Their own word. */
  plan?: CoursePlan
}

export interface RatingLine { discipline: DisciplineId; rating: number; /** The same rating from coach- and video-verified results only. */ verified: number; status: RatingStatus; provisional: boolean; /** Share of the rating that rests on each kind of result. */ share: Record<EvidenceTier, number> }

export interface AssessmentLine {
  session: AssessmentSession
  participant: AssessmentParticipant
  at: string
  handedIn: boolean
  /** Results given, by how each is known. Skipped tests are not results. */
  byTier: Record<ResultTier, number>
  results: number
  /** The Aura this assessment alone produces; `null` with nothing rated in it. */
  aura: number | null
  /** The assessment it is compared against, when this athlete took that one too. */
  baseline: { id: string; title: string; aura: number | null } | null
  /** This one minus the baseline. */
  change: number | null
}

export interface GoalLine { skillId: string; name: string; state: SkillState; progress: number }

export interface AthleteView extends AthleteRow {
  /** Sessions finished in each of the last 12 weeks, oldest first. The last week is still running. */
  weeks: { range: Range; sessions: number }[]
  history: SessionLine[]
  courseLines: CourseLine[]
  ratings: RatingLine[]
  /** Aura at the end of each of the last 12 weeks (the last: now), from the results they had by then. */
  auraSeries: { range: Range; aura: number | null }[]
  reached: { skillId: string; name: string; at: string; tier: EvidenceTier }[]
  /** Best result on each rated exercise, estimates left out. Each keeps its tier. */
  records: PersonalRecord[]
  /** Results, newest first, by tier. `estimated` holds the estimates: not results. */
  results: Record<EvidenceTier, Evidence[]>
  assessments: AssessmentLine[]
  goals: GoalLine[]
  feedback: Feedback[]
  /** The look they chose, in words. Their own choice; never an input to a rating. */
  look: { theme: string; character: string | null; form: string | null; finish: string | null } | null
}

const sourceOf = (snap: Snapshot, l: WorkoutLog): Pick<SessionLine, 'source' | 'from'> => {
  if (l.source.type === 'course') { const id = l.source.courseId; return { source: 'course', from: snap.courses.find((c) => c.id === id)?.title ?? 'A course' } }
  if (l.source.type === 'goal') return { source: 'goal', from: `Goal: ${skillById[l.source.skillId]?.name ?? l.source.skillId}` }
  return { source: 'library', from: 'Library workout' }
}

/** How far one athlete is in one course. */
export function courseLine(snap: Snapshot, athleteId: string, course: Course, enrollment: Enrollment): CourseLine {
  const doneIds = new Set(snap.logs.filter((l) => l.athleteId === athleteId && l.finishedAt && l.source.type === 'course').map((l) => (l.source as { sessionId: string }).sessionId))
  if (course.personal) {
    const own = enrollment.plan ? courseFor(course, snap.evidence.filter((e) => e.athleteId === athleteId), enrollment.plan) : course
    const sessions = own.weeks.flatMap((w) => w.sessions)
    return { course, enrollment, personal: true, done: sessions.filter((s) => doneIds.has(s.id)).length, planned: null, total: sessions.length, plan: enrollment.plan }
  }
  const joined = new Date(enrollment.joinedAt).getTime() - DAY
  let planned = 0, done = 0, total = 0
  course.weeks.forEach((w, wi) => w.sessions.forEach((s) => {
    total++
    const date = sessionDate(course, wi, s.day)
    if (date > snap.now || date.getTime() < joined) return
    planned++
    if (doneIds.has(s.id)) done++
  }))
  return { course, enrollment, personal: false, done, planned, total }
}

export function athleteView(snap: Snapshot, athlete: Athlete): AthleteView {
  const row = athleteRow(snap, athlete), id = athlete.id
  const logs = logsOf(snap, id), all = snap.evidence.filter((e) => e.athleteId === id), real = all.filter((e) => e.tier !== 'estimated')
  const weeks = lastWeeks(12, snap.now)
  const ratings = allRatings(real), statuses = skillStatuses(real)

  const results = { estimated: [], self: [], observed: [], coach: [], video: [] } as Record<EvidenceTier, Evidence[]>
  for (const e of all.slice().sort((a, b) => b.date.localeCompare(a.date))) results[e.tier].push(e)

  const sessions = new Map(snap.assessments.map((s) => [s.id, s]))
  const mine = snap.participants.filter((p) => p.athleteId === id)
  const auraOf = (p: AssessmentParticipant, s: AssessmentSession) => { const prof = profileOf(p.results, s.stations); return Object.values(prof.ratings).some((r) => r > 0) ? prof.aura : null }
  const assessments: AssessmentLine[] = mine.flatMap((participant) => {
    const session = sessions.get(participant.sessionId)
    if (!session) return []
    const given = Object.values(participant.results).filter((r) => !r.skipped)
    const byTier: Record<ResultTier, number> = { self: 0, observed: 0, coach: 0 }
    for (const r of given) byTier[r.tier]++
    const aura = auraOf(participant, session)
    const base = session.baselineId ? sessions.get(session.baselineId) : undefined, basePart = base && mine.find((p) => p.sessionId === base.id)
    const baseline = base && basePart ? { id: base.id, title: base.title, aura: auraOf(basePart, base) } : null
    return [{ session, participant, at: participant.submittedAt ?? participant.joinedAt, handedIn: !!participant.submittedAt, byTier, results: given.length, aura, baseline, change: baseline && aura !== null && baseline.aura !== null ? aura - baseline.aura : null }]
  }).sort((a, b) => b.at.localeCompare(a.at))

  const style = athlete.style, theme = style && isThemeId(style.theme) ? THEMES[style.theme] : null
  const byCourse = new Map(snap.courses.map((c) => [c.id, c]))

  return {
    ...row,
    weeks: weeks.map((range) => ({ range, sessions: logs.filter((l) => inRange(l.finishedAt, range)).length })),
    history: logs.map((l) => ({ id: l.id, title: l.title, at: l.finishedAt!, ...sourceOf(snap, l), rpe: l.rpe, note: l.note || undefined, sets: l.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0) })),
    courseLines: snap.enrollments.filter((e) => e.athleteId === id).flatMap((e) => { const c = byCourse.get(e.courseId); return c && c.status !== 'draft' ? [courseLine(snap, id, c, e)] : [] }),
    ratings: DISCIPLINE_IDS.map((d) => ({ discipline: d, rating: ratings[d].rating, verified: ratings[d].verified, status: ratings[d].status, provisional: ratings[d].provisional, share: ratings[d].share })),
    auraSeries: weeks.map((range) => ({ range, aura: auraAt(snap, id, range.to > snap.now ? new Date(snap.now.getTime() + 1) : range.to) })),
    reached: Object.entries(statuses).flatMap(([skillId, s]) => (s.state === 'mastered' && !s.implied && s.achievedAt ? [{ skillId, name: skillById[skillId]?.name ?? skillId, at: s.achievedAt, tier: s.tier ?? 'self' }] : [])).sort((a, b) => b.at.localeCompare(a.at)),
    records: personalRecords(real),
    results,
    assessments,
    goals: athlete.goals.flatMap((skillId) => { const skill = skillById[skillId], s = statuses[skillId]; return skill ? [{ skillId, name: skill.name, state: s?.state ?? 'locked', progress: s?.progress ?? 0 }] : [] }),
    feedback: snap.feedback.filter((f) => f.athleteId === id).sort((a, b) => b.date.localeCompare(a.date)),
    look: style && theme ? { theme: theme.name, character: style.character ? (style.character === 'female' ? 'Female character' : 'Male character') : null, form: style.forms?.[theme.universe] ? formOf(theme.universe, style.forms[theme.universe]).name : null, finish: style.finishes?.[theme.universe] ? finishOf(theme.universe, style.finishes[theme.universe]).name : null } : null,
  }
}
