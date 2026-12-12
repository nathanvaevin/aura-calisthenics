import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { THEMES as AURAS, SKETCH_AURAS, themeById } from '@/visual/aura/themes'
import { SCENES, SKETCH_PLACES, SKETCH_STAGES, sceneById, scenesOn } from '@/visual/scenes'
import { STYLES } from '@/visual/styles'
import { UNIVERSES, UNIVERSE_IDS } from '@/theme/themes'
import { IDEAS, LAB, SKETCHES, STAGES, STAGE_RULES, TODAY, labById } from './universes'

const root = resolve(__dirname, '../../..')

describe('the universes being sketched', () => {
  it('are told in four stages, reached by the same rules the scoring already answers', () => {
    expect(STAGES).toBe(SKETCH_STAGES)
    expect(STAGE_RULES).toHaveLength(STAGES)
    expect(STAGE_RULES[0]).toEqual({ kind: 'start' })
    for (const u of LAB) {
      expect(u.stages, u.id).toHaveLength(STAGES)
      expect(u.auras, u.id).toHaveLength(STAGES)
      for (const a of u.auras) expect(themeById[a.id], `${u.id}: ${a.id}`).toBeDefined()
    }
    // One standard for all of them: a universe tells the rule in its own words, and never changes it.
    for (const u of SKETCHES) expect(u.stages.map((s) => s.rule), u.id).toEqual(STAGE_RULES)
    // Those that exist are shown with their own real unlocks.
    for (const u of TODAY) for (const s of u.stages) expect(UNIVERSES[u.universe].list.some((f) => f.unlock === s.rule), u.id).toBe(true)
  })

  it('reach no athlete: their places are on no stage and their Auras in no list', () => {
    for (const p of SKETCH_PLACES) {
      expect(Object.keys(p.on), p.id).toEqual([])
      expect(SCENES.some((s) => s.id === p.id || s.paint === p.paint), p.id).toBe(false)
    }
    for (const stage of ['aura', 'power', 'power-light', 'iron', 'winter'] as const) expect(scenesOn(stage).some((s) => s.id.includes('@')), stage).toBe(false)
    const worn = UNIVERSE_IDS.flatMap((u) => UNIVERSES[u].list.map((f) => f.aura))
    for (const a of SKETCH_AURAS) {
      expect(AURAS.some((t) => t.id === a.id), a.id).toBe(false)
      expect(worn, a.id).not.toContain(a.id)
      // At rest an Aura is its outline and its field: ribbons join no burst.
      expect(a.act.with, a.id).not.toContain('ribbons')
    }
  })

  it('have a place painted for every stage, a treatment of the Aura build, and a look for the skill world', () => {
    const source = readFileSync(resolve(root, 'src/visual/sketchPlaces.ts'), 'utf8')
    for (const u of SKETCHES) {
      for (let n = 0; n < STAGES; n++) {
        const place = sceneById(u.place(n))
        expect(place, `${u.id} at ${n}`).toBeDefined()
        expect(new RegExp(`SCENE == ${place!.paint}\\b`).test(source), place!.id).toBe(true)
      }
      expect(u.universe).toBe('aura')
      expect(STYLES.aura.variants?.[u.variant!], u.id).toBeDefined()
      expect(u.skin, u.id).toBeDefined()
    }
  })

  it('wear only shapes that exist for both characters, and earn them a stage at a time', () => {
    const files = readdirSync(resolve(root, 'public/characters/wear'))
    for (const u of LAB) for (const k of u.kit) {
      for (const who of ['male', 'female']) expect(files, `${u.id}: ${k.name}`).toContain(`${k.piece.file}-${who}.glb`)
      expect(k.at).toBeGreaterThanOrEqual(0)
      expect(k.at).toBeLessThan(STAGES)
    }
    for (const u of SKETCHES) expect(u.kit.map((k) => k.at), u.id).toEqual([1, 2, 3])
  })

  it('are described by what they are like, never by a kind of athlete', () => {
    const labels = /\b(achiever|competitor|explorer|socialis|introvert|extrovert|type of athlete|personality|motivat)/i
    for (const u of LAB) expect(labels.test([u.name, u.line, ...u.qualities, ...u.stages.flatMap((s) => [s.name, s.moment, s.telling])].join(' ')), u.id).toBe(false)
  })

  it('each say why they are there: a reason for training, never a kind of person', () => {
    // A reason is anyone's to have. Who has it more often, on average, is for the owner to know and not for the app to say.
    const who = /\b(men|man|women|woman|male|female|boys?|girls?|masculine|feminine|guys?|ladies|older people|the young|beginners?)\b/i
    const kinds = /\b(achiever|competitor|explorer|socialis|introvert|extrovert|type of athlete|personality)/i
    for (const u of [...LAB, ...IDEAS]) {
      const w = 'why' in u ? u.why : u
      expect(w.says, u.id).toHaveLength(3)
      for (const line of [w.idea, ...w.says, w.gives, w.known]) expect(line.length, `${u.id}: ${line}`).toBeGreaterThan(10)
      // What someone says is theirs: in the first person.
      for (const line of w.says) expect(/\b(I|my|me)\b/.test(line), `${u.id}: ${line}`).toBe(true)
      const told = [w.idea, ...w.says, w.gives].join(' ')
      expect(who.test(told), u.id).toBe(false)
      expect(kinds.test([told, w.known].join(' ')), u.id).toBe(false)
    }
    // No two are made around the same idea.
    const all = [...LAB.map((u) => u.why.idea), ...IDEAS.map((i) => i.idea)]
    expect(new Set(all).size).toBe(all.length)
  })

  it('lists the ideas nothing is built for in words only', () => {
    const names = new Set([...LAB.map((u) => u.name), ...LAB.map((u) => u.id)])
    for (const i of IDEAS) {
      expect(names.has(i.name) || names.has(i.id), i.id).toBe(false)
      expect(i.world.length, i.id).toBeGreaterThan(40)
      for (const c of i.colours) expect(c, i.id).toMatch(/^#[0-9a-f]{6}$/)
      if (i.near) expect(labById[i.near], `${i.id}: near ${i.near}`).toBeDefined()
      // Nothing is drawn for one: no Aura, no place, no look carries its id.
      expect(SKETCH_AURAS.some((a) => a.id.startsWith(i.id.slice(0, 3) + '-')), i.id).toBe(false)
      expect(SKETCH_PLACES.some((p) => p.id.startsWith(i.id)), i.id).toBe(false)
    }
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(IDEAS.length)
  })

  it('are read by nothing in the scoring', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]))
    const scoring = resolve(root, 'src/domain/scoring')
    expect(existsSync(scoring)).toBe(true)
    for (const f of walk(scoring)) expect(/features\/lab|sketchPlaces|SKETCH_/.test(readFileSync(f, 'utf8')), f).toBe(false)
  })
})
