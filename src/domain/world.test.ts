import { describe, expect, it } from 'vitest'
import { DISCIPLINES, SKILLS, skillById, skillsOf } from './catalog'
import { skillStatuses } from './scoring/skills'
import type { Evidence } from './types'
import { BRANCHES, milestoneOf, universeOf, worldOf, worldState } from './world'

const ev = (exerciseId: string, value: number, date = '2026-11-01'): Evidence => ({ id: `${exerciseId}-${value}-${date}`, athleteId: 'a', exerciseId, value, date, tier: 'self', source: 'manual' } as Evidence)

describe('the skill tree as a world', () => {
  it('is worked out from the catalogue: every skill has a stone in its discipline\'s world, and nothing else does', () => {
    let stones = 0
    for (const d of DISCIPLINES) {
      const w = worldOf(d.id)
      expect(w.spots.map((p) => p.skill.id).sort(), d.id).toEqual(skillsOf(d.id).map((s) => s.id).sort())
      expect(new Set(w.islands.flatMap((i) => i.spots)).size, d.id).toBe(w.spots.length)
      stones += w.spots.length
    }
    expect(stones).toBe(SKILLS.length)
  })

  it('names every branch, and makes each a chain that only goes up', () => {
    for (const d of DISCIPLINES) {
      const w = worldOf(d.id)
      for (const island of w.islands) {
        expect(BRANCHES[d.id][island.lane], `${d.id} lane ${island.lane}`).toBeTruthy()
        expect(island.name.length).toBeGreaterThan(2)
        const ys = island.spots.map((id) => w.byId[id].y)
        for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1], `${island.id} ${island.spots[i]}`).toBeGreaterThanOrEqual(1.19)
        // The top of a chain is something to steer by.
        expect(w.byId[island.spots.at(-1)!].landmark, island.id).toBe(true)
      }
    }
  })

  it('stands every skill above what it needs, and no two stones on top of each other', () => {
    for (const d of DISCIPLINES) {
      const w = worldOf(d.id)
      for (const b of w.bridges) {
        expect(w.byId[b.to], b.to).toBeDefined()
        if (b.abroad) { expect(skillById[b.from].discipline).toBe(b.abroad); expect(w.byId[b.from]).toBeUndefined() }
        else expect(w.byId[b.to].y - w.byId[b.from].y, `${b.from} → ${b.to}`).toBeGreaterThanOrEqual(0.69)
      }
      for (const a of w.spots) for (const b of w.spots) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${a.skill.id} ${b.skill.id}`).toBeGreaterThan(0.8)
      expect(Math.min(...w.spots.map((p) => p.y))).toBe(0)
      expect(w.height).toBeGreaterThan(8)
    }
    // Every prerequisite in the catalogue is a bridge somewhere, the eleven between disciplines among them.
    const bridges = DISCIPLINES.flatMap((d) => worldOf(d.id).bridges)
    expect(bridges.length).toBe(SKILLS.reduce((n, s) => n + s.requires.length, 0))
    expect(bridges.filter((b) => b.abroad).length).toBe(11)
  })

  it('shows an athlete where they stand, what is open, and the next one or two places to go', () => {
    const w = worldOf('handstand')
    // Nothing done: at the first stone; what needs nothing is open; the heights are in the mist.
    const none = worldState(w, skillStatuses([]), [])
    expect(none.here).toBe('hs-pike-30')
    expect(none.states['hs-pike-30']).toBe('available')
    expect(none.states['hs-wall-walk-3']).toBe('locked')
    expect(none.states['hs-oah-30'] ?? none.states[w.islands.at(-1)!.spots.at(-1)!]).toBe('far')
    expect(none.horizon).toEqual(['hs-pike-30'])
    expect(none.mastered).toBe(0)
    // Some way up: standing on the last thing reached, two places ahead, both open.
    const st = skillStatuses([ev('pike-hold', 40, '2026-10-01'), ev('wall-walk', 3, '2026-10-20'), ev('chest-to-wall-hs', 20, '2026-11-02')])
    const some = worldState(w, st, [])
    expect(some.here).toBe('hs-wall-walk-3')
    expect(some.horizon).toHaveLength(2)
    for (const id of some.horizon) expect(some.states[id]).toBe('available')
    // What is nearest to done comes first: the chest-to-wall hold is two thirds there.
    expect(some.horizon[0]).toBe('hs-ctw-30')
    expect(some.mastered).toBe(2)
    // A destination: the way to it is marked, and what it asks for next leads the horizon.
    const aimed = worldState(w, st, ['hs-free-10', 'pull-first'])
    expect(aimed.goals).toEqual(['hs-free-10'])
    expect(aimed.path.has('hs-free-10') && aimed.path.has('hs-ctw-60')).toBe(true)
    expect(aimed.path.has('hs-wall-walk-3')).toBe(false)
    expect(aimed.path.has(aimed.horizon[0])).toBe(true)
  })

  it('tells a step from a milestone', () => {
    const st = skillStatuses([ev('pike-hold', 40), ev('wall-walk', 3)])
    // The next hold in the same band is a step; a destination the athlete set is a milestone; so is the top of a chain, and the first skill of a higher band.
    expect(milestoneOf('hs-btw-30', skillStatuses([ev('pike-hold', 40), ev('wall-walk', 3), ev('headstand', 30)]), [])).toBe('small')
    expect(milestoneOf('hs-btw-30', st, ['hs-btw-30'])).toBe('major')
    expect(milestoneOf('hs-elbow-lever-10', st, [])).toBe('major')
    expect(milestoneOf('hs-ctw-30', st, [])).toBe('major')
    expect(milestoneOf('nothing', st, [])).toBe('small')
  })

  it('has a universe of six worlds and the ways between them', () => {
    const u = universeOf(skillStatuses([ev('pike-hold', 40)]))
    expect(u.worlds.map((w) => w.discipline)).toEqual(DISCIPLINES.map((d) => d.id))
    expect(u.worlds.reduce((n, w) => n + w.total, 0)).toBe(SKILLS.length)
    expect(u.worlds.find((w) => w.discipline === 'handstand')!.mastered).toBe(1)
    expect(u.ways.reduce((n, w) => n + w.count, 0)).toBe(11)
    for (const w of u.ways) expect(w.from).not.toBe(w.to)
  })
})
