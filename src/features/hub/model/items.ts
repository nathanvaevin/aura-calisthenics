/**
 * The hub's own records: what the owner manages. One shape for all of them (a work item with a kind), so a new kind
 * of record is data, not a new table: campaigns, projects, tasks, milestones, decisions, experiments, insights and
 * the weekly review. Links join them (an insight to the project it became, a project to its experiment), and every
 * change leaves an event, so an item's history can be read back. Plain data and rules; nothing here touches an
 * athlete's record.
 */
import type { Basis, Group, Measure, Range, Ref } from './types'

export type Kind = 'campaign' | 'project' | 'task' | 'milestone' | 'decision' | 'experiment' | 'insight' | 'week'

export interface HubItem {
  id: string
  kind: Kind
  title: string
  /** Description, in the owner's words. */
  body: string
  status: string
  /** 0 none · 1 low · 2 medium · 3 high. */
  priority: number
  /** What it belongs to: a task, milestone or decision to its project or campaign. */
  parentId: string | null
  /** A day, `2026-12-20`. */
  due: string | null
  /** What only this kind has (see the `…Data` types below). */
  data: Record<string, unknown>
  createdAt: string
  updatedAt: string
  /** Removed: kept so another device learns of it, and never shown. */
  deletedAt: string | null
}

/** `from` led to `to` (an insight to a project, a project to its experiment), or the two simply belong together. */
export interface HubLink { id: string; fromId: string; toId: string; rel: 'from' | 'related'; createdAt: string }

export interface HubEvent { id: string; itemId: string; at: string; type: 'created' | 'status' | 'edited' | 'linked' | 'note' | 'measured' | 'decided'; text: string }

export interface StatusDef { id: string; label: string; open: boolean }
const st = (id: string, label: string, open = true): StatusDef => ({ id, label, open })

export interface KindDef { id: Kind; name: string; plural: string; statuses: StatusDef[]; line: string }

/**
 * A project's statuses are the improvement workflow itself (the sixth brief): an idea is planned, built, tested,
 * released, measured, and then kept, improved or reversed.
 */
export const KINDS: Record<Kind, KindDef> = {
  campaign: { id: 'campaign', name: 'Campaign', plural: 'Campaigns', line: 'Something run with athletes for a time: research, a challenge, a launch.', statuses: [st('planned', 'Planned'), st('running', 'Running'), st('finished', 'Finished', false), st('stopped', 'Stopped', false)] },
  project: { id: 'project', name: 'Project', plural: 'Projects', line: 'A change to Aurathletics, from idea to result.', statuses: [st('idea', 'Idea'), st('planned', 'Planned'), st('building', 'Building'), st('testing', 'Testing'), st('released', 'Released'), st('measuring', 'Measuring'), st('kept', 'Kept', false), st('improved', 'To improve', true), st('reversed', 'Reversed', false), st('dropped', 'Dropped', false)] },
  task: { id: 'task', name: 'Task', plural: 'Tasks', line: 'One thing to do.', statuses: [st('todo', 'To do'), st('doing', 'Doing'), st('done', 'Done', false), st('dropped', 'Dropped', false)] },
  milestone: { id: 'milestone', name: 'Milestone', plural: 'Milestones', line: 'A point a project has to reach.', statuses: [st('open', 'Open'), st('reached', 'Reached', false), st('dropped', 'Dropped', false)] },
  decision: { id: 'decision', name: 'Decision', plural: 'Decisions', line: 'Something only you decide.', statuses: [st('open', 'Waiting for you'), st('decided', 'Decided', false), st('dropped', 'Dropped', false)] },
  experiment: { id: 'experiment', name: 'Experiment', plural: 'Experiments', line: 'A change tried on purpose, measured before and after.', statuses: [st('draft', 'Draft'), st('running', 'Running'), st('measured', 'Measured'), st('concluded', 'Concluded', false)] },
  insight: { id: 'insight', name: 'Insight', plural: 'Insights', line: 'Something noticed, kept with the evidence it rests on.', statuses: [st('new', 'New'), st('reviewing', 'Reviewing'), st('accepted', 'Accepted', false), st('dismissed', 'Dismissed', false)] },
  week: { id: 'week', name: 'Weekly review', plural: 'Weekly reviews', line: 'What you wrote down for a week.', statuses: [st('open', 'Open'), st('closed', 'Closed', false)] },
}

export const PRIORITIES = ['None', 'Low', 'Medium', 'High'] as const

export const statusOf = (item: Pick<HubItem, 'kind' | 'status'>): StatusDef => KINDS[item.kind].statuses.find((s) => s.id === item.status) ?? KINDS[item.kind].statuses[0]
export const isOpen = (item: Pick<HubItem, 'kind' | 'status'>) => statusOf(item).open

// ── What each kind keeps in `data` ───────────────────────────────────────

export const CAMPAIGN_TYPES = [['research', 'Athlete research'], ['experiment', 'Product experiment'], ['course', 'Course launch'], ['seasonal', 'Seasonal experience'], ['challenge', 'Challenge'], ['feedback', 'Feedback'], ['other', 'Other']] as const
export interface CampaignData { type?: string; objective?: string; start?: string; end?: string; who?: string; results?: string; /** A research study whose numbers this campaign shows live. */ study?: string; /** A course it is about. */ courseId?: string }

/** The checks a change passes before and after release (the sixth brief, §8). They name the project's real tools. */
export const CHECKS = [
  ['tests', 'Automated tests pass', '`npm test`'],
  ['sizes', 'Looked at on a phone and on a desktop', 'both sizes, in a real browser'],
  ['database', 'Database step checked', '`npm run db:check`; a new migration is run on the live project by you'],
  ['permissions', 'Who may see and change it is checked', 'the access rules in `db:check`, and as an athlete in the app'],
  ['regression', 'What existed still works', 'the public-site checks after publishing'],
  ['rollback', 'There is a way back', 'the build before it can be published again; a migration never deletes data'],
] as const
export interface ProjectData { objective?: string; result?: string; checks?: Record<string, boolean> }

export interface DecisionData { options?: string; decided?: string; decidedAt?: string }

/** A measurement as it was taken: kept, so the comparison still stands when the data has moved on. */
export interface Reading { metric: string; group: Group; from: string; to: string; takenAt: string; measure: Measure }
export const CONCLUSIONS = [['keep', 'Keep the change'], ['improve', 'Improve it and measure again'], ['reverse', 'Reverse the change'], ['unclear', 'Not clear yet']] as const
export interface ExperimentData {
  problem?: string; hypothesis?: string; change?: string
  /** Whose numbers. */
  target?: Group
  /** The success measurement: a metric id. */
  metric?: string
  /** The length of the period measured before and after, in days. */
  days?: number
  startedAt?: string
  baseline?: Reading | null
  result?: Reading | null
  conclusion?: string | null
  learned?: string
}

export interface InsightData {
  basis?: Basis
  /** Where it came from: a rule of the hub, an AI's proposal, or the owner. */
  source?: 'rule' | 'ai' | 'own'
  /** The finding it was taken from, so the same finding is not taken twice. */
  key?: string
  how?: string
  refs?: Ref[]
}

export interface WeekData { /** The Monday of the week, `2026-12-07`. */ week?: string; learned?: string; focus?: string }

// ── Reading across items ─────────────────────────────────────────────────

export const live = (items: HubItem[]) => items.filter((i) => !i.deletedAt)
export const ofKind = (items: HubItem[], kind: Kind) => live(items).filter((i) => i.kind === kind)
export const childrenOf = (items: HubItem[], id: string, kind?: Kind) => live(items).filter((i) => i.parentId === id && (!kind || i.kind === kind))

/** Everything joined to an item by a link, in either direction. */
export function linkedTo(items: HubItem[], links: HubLink[], id: string): { item: HubItem; link: HubLink; dir: 'from' | 'to' }[] {
  const byId = new Map(live(items).map((i) => [i.id, i]))
  return links.flatMap((link) => {
    const other = link.fromId === id ? link.toId : link.toId === id ? link.fromId : null
    const item = other ? byId.get(other) : undefined
    return item ? [{ item, link, dir: link.fromId === id ? ('to' as const) : ('from' as const) }] : []
  })
}

/** Tasks done of the tasks an item has. */
export function progressOf(items: HubItem[], id: string): { done: number; total: number } {
  const tasks = childrenOf(items, id, 'task').filter((t) => t.status !== 'dropped')
  return { done: tasks.filter((t) => t.status === 'done').length, total: tasks.length }
}

/** High first, then what is due soonest, then the newest. */
export const byPriority = (a: HubItem, b: HubItem) => b.priority - a.priority || (a.due ?? '9999').localeCompare(b.due ?? '9999') || b.updatedAt.localeCompare(a.updatedAt)

/** Whether a period can be measured yet: it has to be over. */
export const readingRange = (r: Reading): Range => ({ from: new Date(r.from), to: new Date(r.to) })
