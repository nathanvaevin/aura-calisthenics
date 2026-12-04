/**
 * The skill tree as a world: where each skill stands, and what an athlete sees of it.
 *
 * Nothing here is drawn, and nothing is laid out by hand. A discipline's world is worked out from its skills alone:
 * each branch of the discipline (a `lane` of the catalogue) is an island chain, each skill a stone in it, each
 * prerequisite a bridge, and height is the skill's rating, as it always was on the tree. Add a skill, a branch or a
 * discipline to the catalogue and its world has it; change a prerequisite and the bridge moves. What an athlete has
 * done (`worldState`) is read from the same statuses the tree, the goals and the ratings read.
 *
 * Presentation only: it reads the scoring and never feeds it. How a world looks (islands, planets, training grounds)
 * belongs to the theme, in `src/visual/world/`; this file knows nothing of that.
 */
import { DISCIPLINES, SKILLS, skillById, skillsOf } from './catalog'
import { BANDS } from './scoring/config'
import { pathTo, type SkillStatuses } from './scoring/skills'
import type { DisciplineId, Skill } from './types'

/**
 * What each branch of a discipline is called, by its lane. The coach's to correct: a name here changes a signpost and
 * nothing else. A lane with no name is called after the first skill on it.
 */
export const BRANCHES: Record<DisciplineId, string[]> = {
  handstand: ['Balances', 'Wall work', 'The handstand', 'Press', 'One arm'],
  pull: ['Rows and back lever', 'Pull-ups', 'Muscle-up', 'Front lever', 'One-arm pull-up'],
  push: ['Dips', 'Push-ups', 'One-arm push-up', 'Handstand push-up', 'Planche'],
  core: ['Plank and rollout', 'Hollow and dragon flag', 'Hanging', 'L-sit to manna'],
  legs: ['Squat', 'Pistol', 'Shrimp', 'Hamstrings', 'Endurance'],
  mobility: ['Deep squat', 'Forward fold', 'Pancake', 'Splits', 'Shoulders and bridge'],
}

/** A skill's stone: where it stands in its world, in the world's own units (about a stride each). +y is up, +z towards the viewer. */
export interface Spot {
  skill: Skill
  island: string
  x: number
  y: number
  z: number
  /** A first, a full, a named skill: a larger stone, something to steer by. */
  landmark: boolean
}

/** A branch of the discipline: a chain of stones, lowest first. */
export interface Island { id: string; lane: number; name: string; spots: string[] }

/** A prerequisite, as a way from one stone to the next. `abroad`: the prerequisite lies in another discipline's world. */
export interface Bridge { from: string; to: string; abroad?: DisciplineId }

export interface World {
  discipline: DisciplineId
  islands: Island[]
  spots: Spot[]
  byId: Record<string, Spot>
  bridges: Bridge[]
  /** How high the world goes, and how wide it is from its middle. */
  height: number
  half: number
}

/** A rating of 100 is this much height; stones of a chain are at least `GAP` apart, and never lower than `STEP` above what they need. */
const RISE = 0.021
const GAP = 1.2
const STEP = 0.7
const ACROSS = 0.9
/** How far back or forward a chain stands, by its place across the world: neighbours are never at the same depth. */
const DEPTH = [-0.85, 0.55, 0, 0.75, -0.6, 0.35, -0.3]

const hash = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}
/** A small amount of its own for each stone, the same every time: -1 to 1. */
const own = (id: string, salt: number) => ((hash(id + salt) % 2001) - 1000) / 1000

/** The skills worth steering by: the first of a movement, a full or one-arm skill, the top of a chain. */
const isLandmark = (s: Skill, top: boolean) => top || s.requires.length === 0 || /First|Full|One-Arm|Manna|Press|Lever|Planche|Muscle-up|Split|Bridge/.test(s.name)

const worlds = new Map<DisciplineId, World>()

/** The world of a discipline. Worked out once; it depends on the catalogue only. */
export function worldOf(discipline: DisciplineId): World {
  const had = worlds.get(discipline)
  if (had) return had
  const skills = skillsOf(discipline)
  const lanes = [...new Set(skills.map((s) => s.lane))].sort((a, b) => a - b)
  const middle = (lanes.length - 1) / 2
  const y = new Map<string, number>()
  const last = new Map<number, number>()
  // Easiest first: a stone stands at its rating's height, clear of the one below it in its chain, and above everything it needs.
  for (const s of [...skills].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))) {
    const needs = s.requires.filter((r) => skillById[r]?.discipline === discipline).map((r) => y.get(r) ?? 0)
    const h = Math.max(s.rating * RISE, (last.get(s.lane) ?? -Infinity) + GAP, ...needs.map((n) => n + STEP))
    y.set(s.id, h)
    last.set(s.lane, h)
  }
  const base = Math.min(...y.values())
  const islands: Island[] = lanes.map((lane) => {
    const chain = skills.filter((s) => s.lane === lane).sort((a, b) => y.get(a.id)! - y.get(b.id)!)
    return { id: `${discipline}:${lane}`, lane, name: BRANCHES[discipline]?.[lane] ?? chain[0].name.split(' · ')[0], spots: chain.map((s) => s.id) }
  })
  const spots: Spot[] = islands.flatMap((island, at) => island.spots.map((id, i) => {
    const s = skillById[id]
    return {
      skill: s, island: island.id,
      x: (at - middle) * ACROSS + own(id, 1) * 0.1,
      y: y.get(id)! - base,
      z: DEPTH[at % DEPTH.length] + own(id, 2) * 0.22,
      landmark: isLandmark(s, i === island.spots.length - 1),
    }
  }))
  const byId = Object.fromEntries(spots.map((p) => [p.skill.id, p])) as Record<string, Spot>
  const bridges: Bridge[] = skills.flatMap((s) => s.requires.map((r) => (skillById[r].discipline === discipline ? { from: r, to: s.id } : { from: r, to: s.id, abroad: skillById[r].discipline })))
  const world: World = { discipline, islands, spots, byId, bridges, height: Math.max(...spots.map((p) => p.y)), half: Math.max(...spots.map((p) => Math.abs(p.x))) + 0.6 }
  worlds.set(discipline, world)
  return world
}

/** How a stone stands for an athlete. `far`: locked, and nothing next to it is open yet; it is out of sight in the mist. */
export type SpotState = 'mastered' | 'available' | 'locked' | 'far'

export interface WorldState {
  states: Record<string, SpotState>
  /** Where the athlete stands: the skill they reached last, or the highest they have; nothing yet, the first stone of the world. */
  here: string
  /** The next one or two places to go: what a goal asks for first, then what is nearest to done. */
  horizon: string[]
  /** Every stone still to be reached on the way to a goal, and the goals themselves that are in this world. */
  path: Set<string>
  goals: string[]
  mastered: number
}

/** What an athlete sees of a world: read from the same statuses as everything else. */
export function worldState(world: World, statuses: SkillStatuses, goals: string[]): WorldState {
  const states: Record<string, SpotState> = {}
  for (const p of world.spots) states[p.skill.id] = statuses[p.skill.id]?.state ?? 'locked'
  // A locked stone can be seen while something it needs is open or done; beyond that the world is still in the mist.
  for (const p of world.spots) {
    if (states[p.skill.id] !== 'locked') continue
    const near = p.skill.requires.some((r) => (statuses[r]?.state ?? 'locked') !== 'locked')
    if (!near) states[p.skill.id] = 'far'
  }
  const path = new Set(goals.flatMap((g) => pathTo(g, statuses).map((s) => s.id)))
  const done = world.spots.filter((p) => states[p.skill.id] === 'mastered')
  const dated = done.filter((p) => statuses[p.skill.id]?.achievedAt && !statuses[p.skill.id].implied).sort((a, b) => (statuses[b.skill.id].achievedAt! < statuses[a.skill.id].achievedAt! ? -1 : 1))
  const here = (dated[0] ?? [...done].sort((a, b) => b.skill.rating - a.skill.rating)[0] ?? [...world.spots].sort((a, b) => a.y - b.y)[0]).skill.id
  const open = world.spots.filter((p) => states[p.skill.id] === 'available')
  const horizon = open
    .sort((a, b) => Number(path.has(b.skill.id)) - Number(path.has(a.skill.id)) || (statuses[b.skill.id]?.progress ?? 0) - (statuses[a.skill.id]?.progress ?? 0) || a.skill.rating - b.skill.rating)
    .slice(0, 2).map((p) => p.skill.id)
  return { states, here, horizon, path, goals: goals.filter((g) => world.byId[g]), mastered: done.length }
}

/**
 * How much an achievement is: a skill reached is `small`; `major` when it is a destination the athlete set, the top of
 * its chain, or the first skill of a higher band than anything they had in this discipline.
 */
export function milestoneOf(skillId: string, statuses: SkillStatuses, goals: string[]): 'small' | 'major' {
  const s = skillById[skillId]
  if (!s) return 'small'
  if (goals.includes(skillId)) return 'major'
  const world = worldOf(s.discipline)
  const island = world.islands.find((i) => i.spots.includes(skillId))
  if (island && island.spots[island.spots.length - 1] === skillId) return 'major'
  const band = (r: number) => BANDS.reduce((at, b, i) => (r >= b.min ? i : at), 0)
  const before = Math.max(-1, ...skillsOf(s.discipline).filter((o) => o.id !== skillId && statuses[o.id]?.state === 'mastered').map((o) => band(o.rating)))
  return band(s.rating) > before ? 'major' : 'small'
}

/** The universe: every discipline's world at a glance, and the ways between them. */
export function universeOf(statuses: SkillStatuses) {
  const worldsOf = DISCIPLINES.map((d) => {
    const all = skillsOf(d.id)
    return { discipline: d.id, total: all.length, mastered: all.filter((s) => statuses[s.id]?.state === 'mastered').length, open: all.filter((s) => statuses[s.id]?.state === 'available').length }
  })
  const ways = new Map<string, number>()
  for (const s of SKILLS) for (const r of s.requires) {
    const from = skillById[r].discipline
    if (from !== s.discipline) ways.set(`${from}>${s.discipline}`, (ways.get(`${from}>${s.discipline}`) ?? 0) + 1)
  }
  return { worlds: worldsOf, ways: [...ways].map(([k, count]) => ({ from: k.split('>')[0] as DisciplineId, to: k.split('>')[1] as DisciplineId, count })) }
}
