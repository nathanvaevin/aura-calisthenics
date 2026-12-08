import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BONES, skeletonOf } from '@/visual/body/skeleton'
import { HANG_FRAMES, HANG_SLOT, SOFT_SLOT } from '@/visual/body/skinning'
import { PATTERNS, sameWear } from '@/visual/wear'
import { performerOf, standardLook } from './cast'
import { DEFAULT_PERSONAL, personalOf, wearing } from './personal'
import { BARE, STARTS_WITH, WEAR, WEARS, WEAR_COLOURS, WEAR_SLOTS, cleanWorn, piecesOf, takenOff, wearById, wearIn, wornOf } from './wear'
import { THEMES } from './themes'

const none = { aura: 0, skills: 0, verified: 0 }

/** The JSON part of a file of something worn. */
function read(file: string, id: 'male' | 'female') {
  const glb = readFileSync(resolve(__dirname, `../../public/characters/wear/${file}-${id}.glb`))
  expect(glb.readUInt32LE(0)).toBe(0x46546c67)
  return { json: JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')), bytes: glb.length }
}

describe('what there is to wear', () => {
  it('has something for every part of the body, each thing in its own place and by its own name', () => {
    expect(new Set(WEAR.map((w) => w.id)).size).toBe(WEAR.length)
    expect(new Set(WEAR.map((w) => w.name)).size).toBe(WEAR.length)
    for (const slot of WEAR_SLOTS) expect(wearIn(slot).length, slot).toBeGreaterThan(0)
    for (const w of WEAR) { expect(WEAR_SLOTS).toContain(w.slot); expect(PATTERNS).toContain(w.pattern); expect(w.line.endsWith('.'), w.id).toBe(true) }
    expect(WEAR.length).toBeGreaterThanOrEqual(18)
    // Five colourways, each two colours that can be told apart.
    expect(WEAR_COLOURS).toHaveLength(5)
    expect(new Set(WEAR_COLOURS.map((c) => c.main)).size).toBe(5)
    for (const c of WEAR_COLOURS) expect(c.main).not.toBe(c.trim)
  })

  // The files are built from the code (`npm run winter:build`). These fail when a thing is listed and its file is not there.
  it.each(['male', 'female'] as const)('has a file for every thing, for the %s character, on the shared skeleton', (id) => {
    const roles = ['wear', 'trim', 'dark', 'gold', 'horn', 'fur', 'ice', 'glass']
    for (const file of new Set(WEAR.map((w) => w.file))) {
      const { json, bytes } = read(file, id)
      expect(json.skins[0].joints.map((n: number) => json.nodes[n].name), file).toEqual(BONES)
      expect(json.scenes[0].extras.height, file).toBeCloseTo(skeletonOf(id).height, 5)
      expect(json.meshes.length, file).toBeGreaterThan(0)
      for (const mesh of json.meshes) {
        const a = mesh.primitives[0].attributes
        expect(a.JOINTS_0, file).toBeDefined()
        expect(a.WEIGHTS_0, file).toBeDefined()
        expect(roles, `${file} ${mesh.name}`).toContain(json.materials[mesh.primitives[0].material].name)
      }
      // Small enough to fetch when it is put on.
      expect(bytes, file).toBeLessThan(450_000)
    }
  })

  it('what hangs says where from: the tails of the Santa hats and the ends of both scarves', () => {
    const hangs = (file: string) => read(file, 'male').json.meshes.filter((m: { primitives: { attributes: Record<string, number> }[] }) => m.primitives[0].attributes._HANG0 !== undefined && m.primitives[0].attributes._HANG1 !== undefined).map((m: { name: string }) => m.name)
    expect(hangs('santa')).toEqual(['cap', 'pompom'])
    expect(hangs('santa-long')).toEqual(['cap', 'pompom'])
    expect(hangs('scarf')).toEqual(['ends'])
    expect(hangs('scarf-long')).toEqual(['ends'])
    expect(hangs('beanie')).toEqual([])
    expect(hangs('sweater')).toEqual([])
    // Which way is down goes to the shaders in a spare place beside the bones, next to the one soft tissue uses: there is room for both.
    expect(HANG_SLOT).toBe(SOFT_SLOT + 1)
    expect((HANG_SLOT + 1) * 4).toBeLessThanOrEqual(Math.pow(Math.ceil(Math.sqrt(BONES.length * 4) / 4) * 4, 2))
    expect(HANG_FRAMES).toEqual(['head', 'upperChest'])
  })

  it('keeps only what exists, one thing to a place', () => {
    expect(cleanWorn(undefined)).toEqual({})
    expect(cleanWorn({ head: { item: 'santa', colour: 'pine' }, neck: { item: 'cape' }, feet: { item: 'santa' }, tail: { item: 'boots' } })).toEqual({ head: { item: 'santa', colour: 'pine' } })
    // A colour that does not exist becomes the first.
    expect(cleanWorn({ feet: { item: 'boots', colour: 'gold' } })).toEqual({ feet: { item: 'boots', colour: 'red' } })
    const pieces = piecesOf({ feet: { item: 'boots', colour: 'midnight' }, head: { item: 'santa', colour: 'red' }, top: { item: 'knit', colour: 'cream' } })
    expect(pieces.map((p) => p.file)).toEqual(['santa', 'sweater', 'boots'])
    expect(pieces[1].pattern).toBe('knit')
    expect(pieces[2].covers).toEqual(['ankles'])
    expect(sameWear(pieces, piecesOf({ head: { item: 'santa', colour: 'red' }, top: { item: 'knit', colour: 'cream' }, feet: { item: 'boots', colour: 'midnight' } }))).toBe(true)
    expect(sameWear(pieces, pieces.slice(1))).toBe(false)
    // What covers the body says so, so the skin under it is left out.
    for (const id of ['sweater', 'knit', 'gloves', 'mittens', 'leg-warmers', 'socks', 'boots', 'shawl']) expect(wearById[id].covers?.length, id).toBeGreaterThan(0)
  })

  it('starts with a Santa hat, which can be changed or taken off for good', () => {
    expect(STARTS_WITH).toEqual({ head: { item: 'santa', colour: 'red' } })
    expect(wearById[STARTS_WITH.head!.item].slot).toBe('head')
    // Nothing chosen yet: the hat is on.
    expect(piecesOf(undefined).map((p) => p.file)).toEqual(['santa'])
    expect(wearing({ ...DEFAULT_PERSONAL, theme: 'winter' }, none, { winter: true }).wear?.map((p) => p.file)).toEqual(['santa'])
    // Another hat instead; a scarf beside it.
    expect(piecesOf({ head: { item: 'beanie', colour: 'pine' } }).map((p) => p.file)).toEqual(['beanie'])
    expect(piecesOf({ neck: { item: 'scarf', colour: 'red' } }).map((p) => p.file)).toEqual(['santa', 'scarf'])
    // Taken off: the place is kept bare, so it does not come back; and that is kept through cleaning, as it is stored.
    expect(takenOff('head')).toEqual({ item: BARE, colour: 'red' })
    expect(takenOff('feet')).toBeUndefined()
    const bare = cleanWorn({ head: takenOff('head') })
    expect(bare).toEqual({ head: { item: BARE, colour: 'red' } })
    expect(wornOf(bare)).toEqual({})
    expect(piecesOf(bare)).toEqual([])
    expect(wearing({ ...DEFAULT_PERSONAL, theme: 'winter', wear: bare }, none, { winter: true }).wear).toBeUndefined()
    // Bare means nothing in a place the character does not start with something in.
    expect(cleanWorn({ feet: { item: BARE, colour: 'red' } })).toEqual({})
    // The hat is winter's: nobody has one in another theme, and nobody in an assessment.
    expect(wearing({ ...DEFAULT_PERSONAL, theme: 'dark' }, none, { winter: true }).wear).toBeUndefined()
    expect(THEMES.winter.opens).toBe('round')
    for (const id of ['dark', 'light', 'power', 'power-light', 'iron'] as const) expect(THEMES[id].opens, id).toBeUndefined()
  })

  it('is worn in Winter Wonderland only, and never in an assessment', () => {
    expect(WEARS).toEqual(['winter'])
    const dressed = { ...DEFAULT_PERSONAL, character: 'female' as const, wear: { head: { item: 'santa', colour: 'red' }, neck: { item: 'scarf-long', colour: 'pine' } } }
    expect(wearing({ ...dressed, theme: 'winter' }, none, { winter: true }).wear?.map((p) => p.file)).toEqual(['santa', 'scarf-long'])
    // Winter switched off, or another theme on: the choice is kept and nothing is worn.
    expect(wearing({ ...dressed, theme: 'winter' }, none, { winter: false }).wear).toBeUndefined()
    for (const theme of ['dark', 'light', 'power', 'power-light', 'iron'] as const) expect(wearing({ ...dressed, theme }, none, { winter: true }).wear, theme).toBeUndefined()
    expect(performerOf(wearing({ ...dressed, theme: 'winter' }, none, { winter: true })).style?.wear).toHaveLength(2)
    expect(performerOf(standardLook('male')).style?.wear).toBeUndefined()
    // Someone with nothing on carries no entry at all.
    expect('wear' in personalOf({ style: { ...DEFAULT_PERSONAL, wear: {} } })).toBe(false)
    expect(personalOf({ style: dressed }).wear).toEqual(dressed.wear)
  })
})
