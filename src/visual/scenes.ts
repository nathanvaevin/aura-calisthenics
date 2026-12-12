/**
 * The places a character can stand in: what is behind it and how the place
 * lights it. Plain data, like the Aura themes: safe to import anywhere.
 *
 * A scene is painted live by a shader (`backdrop.ts`, `signature.ts`), from rules and
 * noise: no picture is loaded, and none of the pictures the owner gave as a
 * direction is in the app. Each belongs to the stages it suits. A stage is
 * what a theme shows its character on: the dark studio of the Aura themes,
 * the storm of Goku, the paper of Goku Light, the black room of Baki.
 *
 * Every stage also has its own plain look (no scene), offered first. Until
 * someone chooses, a stage shows its default, where it has one
 * (`DEFAULT_SCENE`), and otherwise its plain look. An official assessment
 * always shows the Aura stage's default, for everyone.
 */
import type { StageLook } from './styles'

export type StageKey = 'aura' | 'power' | 'power-light' | 'iron' | 'winter'
export const stageKeyOf = (universe: 'aura' | 'power' | 'iron' | 'winter', variant?: string): StageKey => (universe === 'power' && variant === 'light' ? 'power-light' : universe)

/** What each stage calls having no scene at all. */
export const PLAIN: Record<StageKey, { name: string; line: string; swatch: [string, string] }> = {
  aura: { name: 'Studio', line: 'Dark and still. Nothing but you.', swatch: ['#161824', '#08090d'] },
  power: { name: 'Burning sun', line: 'Fire at your back.', swatch: ['#ff7d1f', '#06080c'] },
  'power-light': { name: 'Red sun', line: 'A red sun on paper.', swatch: ['#e4502e', '#e9e7e2'] },
  iron: { name: 'Black room', line: 'One hard light.', swatch: ['#3a2a20', '#090807'] },
  winter: { name: 'Clear night', line: 'Cold, dark and still. Nothing but you.', swatch: ['#1c2c4a', '#060a14'] },
}

export interface SceneDef {
  id: string
  name: string
  line: string
  /** Which painting the shader does (`uScene` in backdrop.ts). */
  paint: number
  /** The stages it is offered on, and how bright it is painted on each (a dark stage wants its evening). */
  on: Partial<Record<StageKey, number>>
  /** The place made for this character: offered first. */
  signature?: boolean
  /** Two colours that stand for it on a button. */
  swatch: [string, string]
  /** What it changes about the stage's light. The stage's own look is kept for the rest. */
  look: Partial<Pick<StageLook, 'backdrop' | 'key' | 'rims' | 'fill' | 'room' | 'exposure' | 'floor'>>
  /** The stage keeps what burns or hangs behind the subject (the red sun on paper). */
  keepSun?: boolean
  /** A fire burns in it: one of the two lights from behind (0 the left, 1 the right) wavers by this share, as firelight does. */
  fire?: { rim: 0 | 1; amount: number }
}

export const SCENES: SceneDef[] = [
  {
    id: 'outside', name: 'Aura outside', line: 'A stone terrace over the sea. The sun going down, the rack against it.',
    paint: 9, signature: true, on: { aura: 0.9 }, swatch: ['#ff9d62', '#2b2c58'],
    look: {
      backdrop: '#20182a',
      key: { colour: '#ffeadb', power: 1.8, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#ff9a56', power: 2.6 }, { colour: '#ffbf8c', power: 1.8 }],
      fill: { sky: '#c9b4d8', ground: '#4a322c', power: 0.4 },
      floor: { colour: '#ff9f62', shadow: 0.46, wash: 0.7 },
    },
  },
  {
    id: 'inside', name: 'Aura inside', line: 'A quiet hall. Dawn through a round window, the rack standing in it.',
    paint: 8, signature: true, on: { aura: 0.94 }, swatch: ['#f6b27a', '#1c1517'],
    look: {
      backdrop: '#120e0f',
      key: { colour: '#fff0de', power: 1.8, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#ffb070', power: 2.6 }, { colour: '#ffcf9e', power: 2.0 }],
      fill: { sky: '#ffdcc0', ground: '#2a1a16', power: 0.36 },
      floor: { colour: '#ffb070', shadow: 0.5, wash: 0.8 },
    },
  },
  {
    id: 'ring', name: 'Universe Tournament', line: 'A ring of stone between the worlds. Nebulae below, the rim alight.',
    paint: 11, signature: true, on: { power: 1 }, swatch: ['#ff9436', '#34205a'],
    look: {
      backdrop: '#0a0716',
      key: { colour: '#fff2e2', power: 2.1, from: [2.2, 3.8, 2.6] },
      rims: [{ colour: '#ff8a2a', power: 2.4 }, { colour: '#9a7cff', power: 1.8 }],
      fill: { sky: '#8f86d8', ground: '#2a1210', power: 0.4 },
      floor: { colour: '#ff9436', shadow: 0.5, wash: 0.9 },
    },
  },
  {
    id: 'ring-ink', name: 'Universe Tournament', line: 'The ring between the worlds, in ink and one red.',
    paint: 12, signature: true, on: { 'power-light': 1 }, swatch: ['#8c8c8e', '#e4502e'], keepSun: true,
    look: {},
  },
  {
    id: 'pit', name: 'The pit', line: 'Sand, planks, and a crowd on its feet.',
    paint: 10, signature: true, on: { iron: 1 }, swatch: ['#b98a55', '#2a0f0c'],
    look: {
      backdrop: '#0c0807',
      key: { colour: '#fff0dc', power: 2.9, from: [2.0, 5.0, 2.0] },
      rims: [{ colour: '#ff6a44', power: 1.1 }, { colour: '#ffe2bc', power: 0.8 }],
      fill: { sky: '#e6d3b6', ground: '#3a2616', power: 0.2 },
      floor: { colour: '#e8c796', shadow: 0.6, wash: 0.6 },
    },
  },
  {
    id: 'dojo', name: 'Dojo', line: 'A wooden hall at the end of the day. Sun through the screens, dust in the light.',
    paint: 1, on: { aura: 0.82, iron: 0.8, power: 0.95 }, swatch: ['#f2b071', '#4a2416'],
    look: {
      backdrop: '#1a0e09',
      key: { colour: '#ffd9a8', power: 2.3, from: [3.4, 3.4, 1.6] },
      rims: [{ colour: '#ffb066', power: 1.7 }, { colour: '#ffd9b8', power: 0.9 }],
      fill: { sky: '#ffe2c2', ground: '#3a1c10', power: 0.42 },
      floor: { colour: '#ffb777', shadow: 0.5, wash: 1.3 },
    },
  },
  {
    id: 'hall', name: 'Hall at dusk', line: 'An empty sports hall. The last light lies long across the floor.',
    paint: 2, on: { aura: 0.9, iron: 0.9 }, swatch: ['#f08a5a', '#161a26'],
    look: {
      backdrop: '#0b0d14',
      key: { colour: '#dfe6ff', power: 1.7, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#ff9a5c', power: 2.2 }, { colour: '#ffc79a', power: 1.5 }],
      fill: { sky: '#aab6d8', ground: '#1a1210', power: 0.3 },
      floor: { colour: '#ff9a5c', shadow: 0.5, wash: 1.2 },
    },
  },
  {
    id: 'meadow', name: 'Mountain meadow', line: 'Open grass under a mountain. Clouds going over, seeds on the wind.',
    paint: 3, on: { power: 0.92, aura: 0.6 }, swatch: ['#6fc04a', '#5aa0e8'],
    look: {
      backdrop: '#1c3a2a',
      key: { colour: '#fff6dc', power: 2.5, from: [2.4, 4.6, 2.2] },
      rims: [{ colour: '#cfe6ff', power: 1.3 }, { colour: '#eaffd6', power: 0.9 }],
      fill: { sky: '#cfe4ff', ground: '#3f7a35', power: 0.6 },
      floor: { colour: '#dfffc0', shadow: 0.4, wash: 0.5 },
    },
  },
  {
    id: 'blossom', name: 'Blossom garden', line: 'Dusk under the cherry trees. Lanterns lit, petals coming down.',
    paint: 4, on: { aura: 0.85, power: 0.95 }, swatch: ['#f5b6c8', '#274036'],
    look: {
      backdrop: '#101c1a',
      key: { colour: '#ffe6d6', power: 1.9, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#ffa85c', power: 1.6 }, { colour: '#ffc4d8', power: 1.3 }],
      fill: { sky: '#f2c4d2', ground: '#1c2e22', power: 0.4 },
      floor: { colour: '#ffb880', shadow: 0.46, wash: 1.2 },
    },
  },
  {
    id: 'ember', name: 'Ember sky', line: 'A sky on fire over a dark field. Sparks going up.',
    paint: 5, on: { power: 1, aura: 0.8, iron: 0.75 }, swatch: ['#ff7a3c', '#2a1238'],
    look: {
      backdrop: '#160a12',
      key: { colour: '#ffe9d2', power: 1.8, from: [2.0, 3.8, 2.8] },
      rims: [{ colour: '#ff7a2a', power: 2.6 }, { colour: '#ffb060', power: 1.7 }],
      fill: { sky: '#ffb48a', ground: '#1a0c14', power: 0.34 },
      floor: { colour: '#ff8a40', shadow: 0.52, wash: 1.4 },
    },
  },
  {
    id: 'storm', name: 'Storm night', line: 'A night full of stars. Far off, lightning in the cloud.',
    paint: 6, on: { power: 1, aura: 1, iron: 0.85 }, swatch: ['#5aa2ff', '#0a1238'],
    look: {
      backdrop: '#060a1c',
      key: { colour: '#e6eeff', power: 1.9, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#5aa2ff', power: 2.2 }, { colour: '#b8a6ff', power: 1.4 }],
      fill: { sky: '#8fa6e8', ground: '#0a0e20', power: 0.34 },
      floor: { colour: '#6fa8ff', shadow: 0.5, wash: 1.2 },
    },
  },
  {
    id: 'ink', name: 'Ink mountains', line: 'Mountains in grey wash, mist between them, a few red petals.',
    paint: 7, on: { 'power-light': 1 }, swatch: ['#8c8c8e', '#e9e7e2'], keepSun: true,
    look: {},
  },
  // ── Winter Wonderland (VISUALS.md §15). Only on the winter stage, which is switched off for athletes until the owner says. ──
  {
    id: 'north-pole', name: 'North Pole', line: 'Cottages in the snow, lamps round the green, and the pole itself.',
    paint: 13, on: { winter: 1 }, swatch: ['#ffb45c', '#16284f'],
    look: {
      backdrop: '#0a1228',
      key: { colour: '#e6efff', power: 1.9, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#ffae5c', power: 1.9 }, { colour: '#8fc4ff', power: 1.7 }],
      fill: { sky: '#a9c4f2', ground: '#33466e', power: 0.5 },
      floor: { colour: '#bcd6ff', shadow: 0.4, wash: 0.8 },
    },
  },
  {
    id: 'penthouse', name: 'Christmas penthouse', line: 'High over a snowy city. A fire in the wall, a tree, presents under it.',
    paint: 14, on: { winter: 1 }, swatch: ['#ffb45c', '#1a1420'], fire: { rim: 0, amount: 0.22 },
    look: {
      backdrop: '#0c0a0e',
      key: { colour: '#ffe9d0', power: 1.9, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#ff9a4a', power: 2.4 }, { colour: '#9ab8ff', power: 1.5 }],
      fill: { sky: '#ffd9b4', ground: '#2a1a14', power: 0.4 },
      floor: { colour: '#ffb070', shadow: 0.5, wash: 0.5 },
    },
  },
  {
    id: 'alpine', name: 'Alpine retreat', line: 'A chalet at the end of the day. The last sun on the peaks, a fire in the stone.',
    paint: 15, on: { winter: 1 }, swatch: ['#ffa66a', '#3c4a86'], fire: { rim: 1, amount: 0.22 },
    look: {
      backdrop: '#120c0a',
      key: { colour: '#ffe6cc', power: 1.9, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#9db4ff', power: 1.6 }, { colour: '#ff9648', power: 2.5 }],
      fill: { sky: '#ffd4ac', ground: '#3a2014', power: 0.42 },
      floor: { colour: '#ffa868', shadow: 0.5, wash: 0.5 },
    },
  },
  {
    id: 'kingdom', name: 'Frozen kingdom', line: 'A court of ice among crystals taller than a house. The palace beyond, a river stopped in its fall.',
    paint: 16, on: { winter: 1 }, swatch: ['#8fdcff', '#3a2a8a'],
    look: {
      backdrop: '#080a20',
      key: { colour: '#e2ecff', power: 1.9, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#6fd0ff', power: 2.4 }, { colour: '#a78bff', power: 2.0 }],
      fill: { sky: '#a9b8ff', ground: '#1c2460', power: 0.46 },
      floor: { colour: '#8fd0ff', shadow: 0.46, wash: 0.9 },
    },
  },
  {
    id: 'village', name: 'Christmas village', line: 'A market square in an old town. Stalls alight, a great tree, snow coming down.',
    paint: 17, on: { winter: 1 }, swatch: ['#ffb060', '#27224a'],
    look: {
      backdrop: '#0c0c1c',
      key: { colour: '#ffeeda', power: 1.9, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#ffa24e', power: 2.2 }, { colour: '#ffc87e', power: 1.7 }],
      fill: { sky: '#b9bfe8', ground: '#3a3046', power: 0.46 },
      floor: { colour: '#ffb46c', shadow: 0.44, wash: 0.8 },
    },
  },
  {
    id: 'forest', name: 'Winter forest', line: 'Firs in deep snow. The moon through them, and now and then the wind.',
    paint: 18, on: { winter: 1 }, swatch: ['#9cc0ff', '#0c1830'],
    look: {
      backdrop: '#070c1a',
      key: { colour: '#dfe9ff', power: 1.8, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#9cc4ff', power: 2.6 }, { colour: '#c4d6ff', power: 2.0 }],
      fill: { sky: '#9fb8ee', ground: '#2a3c6a', power: 0.46 },
      floor: { colour: '#a9c8ff', shadow: 0.5, wash: 0.8 },
    },
  },
  {
    id: 'lake', name: 'Frozen lake', line: 'Open ice under the northern lights. Lanterns of ice, a candle in each.',
    paint: 19, on: { winter: 1 }, swatch: ['#54f0a0', '#0a1830'],
    look: {
      backdrop: '#04080f',
      key: { colour: '#e2f2ff', power: 1.8, from: [1.8, 4.2, 3.0] },
      rims: [{ colour: '#58f0a8', power: 2.2 }, { colour: '#a98cff', power: 1.9 }],
      fill: { sky: '#8fd8c4', ground: '#0e2434', power: 0.42 },
      floor: { colour: '#74f0c0', shadow: 0.46, wash: 0.7 },
    },
  },
  {
    id: 'loft', name: 'Snowed-in loft', line: 'A training loft under the rafters. Frost on the window, the stove going.',
    paint: 20, on: { winter: 1 }, swatch: ['#ff9a4a', '#2c3c70'], fire: { rim: 1, amount: 0.2 },
    look: {
      backdrop: '#0e0a08',
      key: { colour: '#ffe8d2', power: 1.9, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#86a8ff', power: 2.0 }, { colour: '#ff9448', power: 2.2 }],
      fill: { sky: '#e8d6c4', ground: '#30201a', power: 0.4 },
      floor: { colour: '#ffa666', shadow: 0.5, wash: 0.5 },
    },
  },
]

/**
 * Where an athlete arrives from the skill tree's world (VISUALS.md §16): places that are never chosen and stand in no
 * list. They belong to no stage (`on` is empty), so `sceneFor` never gives one to anyone; only the world's own way
 * into an exercise names one.
 */
export const ARRIVALS: SceneDef[] = [
  {
    id: 'sky-terrace', name: 'Sky terrace', line: 'A terrace on the mountain of your world, a gate behind it and the peak above.',
    paint: 21, on: {}, swatch: ['#f2a36b', '#2a1f5c'],
    look: {
      backdrop: '#1a1230',
      key: { colour: '#ffe6d2', power: 1.9, from: [1.8, 4.0, 3.0] },
      rims: [{ colour: '#ff9a56', power: 2.5 }, { colour: '#c9a6ff', power: 1.7 }],
      fill: { sky: '#d9b8e8', ground: '#4a3040', power: 0.44 },
      floor: { colour: '#ffb07a', shadow: 0.46, wash: 0.6 },
    },
  },
]

type Light = SceneDef['look']
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const between = (a: string, b: string, t: number) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const num = (a: number, b: number, t: number) => a + (b - a) * t
/** The light of a place part of the way from how it is first seen to how it is last seen. */
function lightBetween(a: Required<Pick<Light, 'backdrop' | 'key' | 'rims' | 'fill' | 'floor'>>, b: typeof a, t: number): Light {
  return {
    backdrop: between(a.backdrop, b.backdrop, t),
    key: { colour: between(a.key.colour, b.key.colour, t), power: num(a.key.power, b.key.power, t), from: a.key.from },
    rims: [0, 1].map((i) => ({ colour: between(a.rims[i].colour, b.rims[i].colour, t), power: num(a.rims[i].power, b.rims[i].power, t) })) as StageLook['rims'],
    fill: { sky: between(a.fill.sky, b.fill.sky, t), ground: between(a.fill.ground, b.fill.ground, t), power: num(a.fill.power, b.fill.power, t) },
    floor: { colour: between(a.floor.colour, b.floor.colour, t), shadow: num(a.floor.shadow, b.floor.shadow, t), wash: num(a.floor.wash ?? 1, b.floor.wash ?? 1, t) },
  }
}

/**
 * The places of the universes being sketched (four, then two and seven more on 2026-12-12) (VISUALS.md §17, `sketchPlaces.ts`). Each is one place that changes
 * with how far its athlete has come, in four stages (`Backdrop.progress`); its light changes with it, so each stage
 * is a scene of its own here, `grove@2`, sharing the painting. For the owner to judge: they belong to no stage
 * (`on` is empty), so no athlete is offered one.
 */
export const SKETCH_STAGES = 4
const SKETCHED: { id: string; name: string; line: string; paint: number; swatch: [string, string]; fire?: SceneDef['fire']; first: Parameters<typeof lightBetween>[0]; last: Parameters<typeof lightBetween>[0] }[] = [
  {
    id: 'terrace', name: 'The high terrace', line: 'Pale stone on the mountain. The summit sinks from overhead to underfoot, and the sun comes up.', paint: 22, swatch: ['#ffd58a', '#27305e'], fire: { rim: 0, amount: 0.1 },
    first: { backdrop: '#0c1024', key: { colour: '#dfe6ff', power: 1.5, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#8fa6e8', power: 1.7 }, { colour: '#c9b8ff', power: 1.1 }], fill: { sky: '#aab6e8', ground: '#1c1c30', power: 0.34 }, floor: { colour: '#8fa0d8', shadow: 0.4, wash: 0.5 } },
    last: { backdrop: '#3a4a86', key: { colour: '#fff4e2', power: 2.2, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ffcf7a', power: 2.9 }, { colour: '#ffe9c2', power: 2.0 }], fill: { sky: '#cfe0ff', ground: '#6a5a48', power: 0.52 }, floor: { colour: '#ffd9a0', shadow: 0.48, wash: 0.8 } },
  },
  {
    id: 'grove', name: 'The grove', line: 'A clearing in an old wood, still water behind. It comes into leaf, and then into its evening.', paint: 23, swatch: ['#9cc46a', '#2c3a2a'],
    first: { backdrop: '#2a3432', key: { colour: '#eef6f2', power: 1.7, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#cfe6dc', power: 1.3 }, { colour: '#e9f2e6', power: 1.0 }], fill: { sky: '#dce8e4', ground: '#3a342a', power: 0.56 }, floor: { colour: '#cfe0d6', shadow: 0.36, wash: 0.4 } },
    last: { backdrop: '#2c3420', key: { colour: '#fff0d6', power: 2.0, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ffc46a', power: 2.6 }, { colour: '#ffe2a8', power: 1.7 }], fill: { sky: '#ffe9c2', ground: '#3a4a22', power: 0.5 }, floor: { colour: '#ffcf7a', shadow: 0.46, wash: 0.7 } },
  },
  {
    id: 'outpost', name: 'The outpost', line: 'A camp on red rock. Lands that were not known show themselves, and a beacon is lit on each.', paint: 24, swatch: ['#49c2b8', '#5a2a22'], fire: { rim: 1, amount: 0.22 },
    first: { backdrop: '#2a1626', key: { colour: '#ffe2cf', power: 1.8, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ff8a4a', power: 2.2 }, { colour: '#ff9a4a', power: 1.9 }], fill: { sky: '#c9a6c8', ground: '#5a2c20', power: 0.42 }, floor: { colour: '#ff9a5c', shadow: 0.46, wash: 0.6 } },
    last: { backdrop: '#141a36', key: { colour: '#e6ecff', power: 1.7, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#8fb4ff', power: 1.9 }, { colour: '#ff9a4a', power: 2.1 }], fill: { sky: '#aebcf0', ground: '#4a2a26', power: 0.4 }, floor: { colour: '#ffb07a', shadow: 0.46, wash: 0.6 } },
  },
  {
    id: 'ashfield', name: 'The ashfield', line: 'Ground a fire has been over. It greens again, and the great tree comes back into leaf.', paint: 25, swatch: ['#ff8a3c', '#231a1c'],
    first: { backdrop: '#120a0a', key: { colour: '#ffe6d6', power: 1.5, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ff5a22', power: 2.3 }, { colour: '#ff8a4a', power: 1.2 }], fill: { sky: '#8a7a80', ground: '#4a1c10', power: 0.3 }, floor: { colour: '#ff6a2a', shadow: 0.5, wash: 0.7 } },
    last: { backdrop: '#5a2e34', key: { colour: '#fff0dc', power: 2.1, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ffb04a', power: 3.0 }, { colour: '#ffd9a0', power: 2.0 }], fill: { sky: '#ffd0c0', ground: '#4a4a20', power: 0.5 }, floor: { colour: '#ffb86a', shadow: 0.46, wash: 0.8 } },
  },
  // Two more, added 2026-12-12 at the owner's word (Flow; and Peace, under the working name The Stillness).
  {
    id: 'river', name: 'The river', line: 'Smooth rock and a thread of water. It finds its course, widens, and runs down to the sea.', paint: 26, swatch: ['#8fe8e0', '#1f4a5c'],
    first: { backdrop: '#1c2a34', key: { colour: '#e6f2f6', power: 1.6, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#a8d8e0', power: 1.5 }, { colour: '#cfe6f0', power: 1.0 }], fill: { sky: '#cfe0e6', ground: '#3a3a34', power: 0.5 }, floor: { colour: '#a8d0d8', shadow: 0.38, wash: 0.45 } },
    last: { backdrop: '#2f6a80', key: { colour: '#fff6e6', power: 2.1, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#7ff0e6', power: 2.6 }, { colour: '#ffe2c0', power: 1.8 }], fill: { sky: '#d6f6ff', ground: '#4a5a52', power: 0.56 }, floor: { colour: '#9ff0e6', shadow: 0.42, wash: 0.8 } },
  },
  {
    id: 'lake', name: 'The lake', line: 'A jetty on wide water. The rain stops, the mist lifts, and at last the water holds the whole night sky.', paint: 27, swatch: ['#c2ccff', '#15173a'],
    first: { backdrop: '#2a2e40', key: { colour: '#e2e6f2', power: 1.5, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#aab2d0', power: 1.2 }, { colour: '#c9cfe6', power: 0.9 }], fill: { sky: '#c2c8dc', ground: '#2c2e3c', power: 0.56 }, floor: { colour: '#aab2d0', shadow: 0.34, wash: 0.4 } },
    last: { backdrop: '#0d0f2c', key: { colour: '#eef0ff', power: 1.7, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#b8c2ff', power: 2.3 }, { colour: '#ffcf8a', power: 1.5 }], fill: { sky: '#9aa4e8', ground: '#2a2440', power: 0.42 }, floor: { colour: '#c2ccff', shadow: 0.42, wash: 0.7 } },
  },
  // Seven more, the same day: the ideas the owner took up (all but The Evergreen).
  {
    id: 'park', name: 'The park', line: 'Bars in a park at dusk. The lamps come on one by one, people arrive, and at last the square is full of light.', paint: 28, swatch: ['#ffb45a', '#3a2a5a'], fire: { rim: 0, amount: 0.16 },
    first: { backdrop: '#2a1c30', key: { colour: '#ffe2cf', power: 1.6, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ff9a5a', power: 1.7 }, { colour: '#c9a6e0', power: 1.1 }], fill: { sky: '#c9a6c8', ground: '#3a2a2c', power: 0.44 }, floor: { colour: '#ff9a5c', shadow: 0.42, wash: 0.5 } },
    last: { backdrop: '#120f24', key: { colour: '#ffe9cf', power: 1.8, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ffb45a', power: 2.6 }, { colour: '#ffcf8a', power: 1.8 }], fill: { sky: '#8f86c8', ground: '#4a3020', power: 0.4 }, floor: { colour: '#ffb86a', shadow: 0.46, wash: 0.7 } },
  },
  {
    id: 'hall', name: 'The hall', line: 'One lamp over a bare floor. The floor is marked out, the stands fill a few rows at a time, and at the last every light is on.', paint: 29, swatch: ['#ff5a4a', '#1a1420'],
    first: { backdrop: '#07080c', key: { colour: '#fff4e2', power: 1.9, from: [0.4, 6.0, 1.0] }, rims: [{ colour: '#c9d0e6', power: 1.0 }, { colour: '#ff6a5a', power: 0.7 }], fill: { sky: '#8a90a8', ground: '#1c1c24', power: 0.24 }, floor: { colour: '#fff0d6', shadow: 0.52, wash: 0.55 } },
    last: { backdrop: '#161820', key: { colour: '#ffffff', power: 2.2, from: [1.8, 4.0, 3.0] }, rims: [{ colour: '#ff5a4a', power: 2.6 }, { colour: '#f2f4ff', power: 2.2 }], fill: { sky: '#d6dcf0', ground: '#3a2426', power: 0.5 }, floor: { colour: '#ffd6cc', shadow: 0.44, wash: 0.7 } },
  },
  {
    id: 'yard', name: 'The yard', line: 'A bare yard with one bar and a wall. It is painted a little more each stage, and given things to climb, swing from and jump off.', paint: 30, swatch: ['#ffd23f', '#2f7ad8'],
    first: { backdrop: '#5a5d62', key: { colour: '#eef0f4', power: 1.5, from: [1.2, 5.0, 3.0] }, rims: [{ colour: '#dfe6f0', power: 1.2 }, { colour: '#c8ccd4', power: 0.8 }], fill: { sky: '#c4c9d2', ground: '#3a3a40', power: 0.6 }, floor: { colour: '#d8dce4', shadow: 0.4, wash: 0.4 } },
    last: { backdrop: '#5a86b8', key: { colour: '#fff6e0', power: 2.3, from: [1.6, 5.0, 2.6] }, rims: [{ colour: '#ffd23f', power: 1.8 }, { colour: '#8fc4ff', power: 1.6 }], fill: { sky: '#bcd8f6', ground: '#5a4a3a', power: 0.7 }, floor: { colour: '#ffe9a8', shadow: 0.5, wash: 0.5 } },
  },
  {
    id: 'spotlight', name: 'The spotlight', line: 'A room to practise in, with a mirror and a rail. Then a black floor and one lamp, a curtain, colour, and at the last a stage with every lamp moving.', paint: 31, swatch: ['#ff6ad0', '#241040'],
    first: { backdrop: '#2a2a2e', key: { colour: '#ffeeda', power: 1.5, from: [-1.5, 4.0, 2.5] }, rims: [{ colour: '#d8dce6', power: 0.9 }, { colour: '#c8c2b8', power: 0.7 }], fill: { sky: '#a8a8b0', ground: '#3a2e26', power: 0.5 }, floor: { colour: '#e8d8c0', shadow: 0.42, wash: 0.4 } },
    last: { backdrop: '#12081c', key: { colour: '#fff4e6', power: 2.0, from: [2.2, 6.0, 2.0] }, rims: [{ colour: '#ff6ad0', power: 2.6 }, { colour: '#8f6aff', power: 2.2 }], fill: { sky: '#8a5ab8', ground: '#3a1430', power: 0.4 }, floor: { colour: '#ffd0f0', shadow: 0.5, wash: 0.65 } },
  },
  {
    id: 'studio', name: 'The studio', line: 'A block of stone in a bare room with a tall north window. Each stage there is less stone and more figure, drawings and studies gather round it, and the room fills with light.', paint: 32, swatch: ['#f2e6d8', '#6a5a52'],
    first: { backdrop: '#3a3835', key: { colour: '#e6eaf0', power: 1.4, from: [-2.4, 4.0, 2.0] }, rims: [{ colour: '#dfe4ec', power: 1.0 }, { colour: '#cfc6b8', power: 0.7 }], fill: { sky: '#b8bcc4', ground: '#4a4038', power: 0.5 }, floor: { colour: '#d8d4cc', shadow: 0.42, wash: 0.4 } },
    last: { backdrop: '#6e6a64', key: { colour: '#fffaf0', power: 2.0, from: [-2.4, 4.5, 2.4] }, rims: [{ colour: '#fff4e0', power: 1.8 }, { colour: '#e9dcc8', power: 1.4 }], fill: { sky: '#e6e8ec', ground: '#6a5a4a', power: 0.7 }, floor: { colour: '#fff2dc', shadow: 0.5, wash: 0.5 } },
  },
  {
    id: 'roofgarden', name: 'The roof garden', line: 'A garden on a roof before it is light, with one lantern. Colour comes into the sky, the sun comes up over the town, and by the last stage it is full morning.', paint: 33, swatch: ['#ffd9a0', '#6ab8e8'],
    first: { backdrop: '#0c1224', key: { colour: '#cfdcff', power: 1.2, from: [-1.0, 4.0, 3.0] }, rims: [{ colour: '#8fb0ff', power: 1.2 }, { colour: '#ffb07a', power: 0.7 }], fill: { sky: '#6a7ab8', ground: '#1c2030', power: 0.4 }, floor: { colour: '#9ab0e8', shadow: 0.4, wash: 0.4 } },
    last: { backdrop: '#7fb0d8', key: { colour: '#fff4dc', power: 2.1, from: [0.8, 3.0, -1.0] }, rims: [{ colour: '#ffd9a0', power: 2.2 }, { colour: '#bfe0ff', power: 1.4 }], fill: { sky: '#cfe6ff', ground: '#6a5a4a', power: 0.7 }, floor: { colour: '#ffe6b8', shadow: 0.5, wash: 0.5 } },
  },
  {
    id: 'skyline', name: 'The skyline', line: 'One flat roof with a bar, before sunrise. A plank to the next roof and a ladder up from it, a water tower and washing on a line, and at the last bulbs strung from roof to roof and the sun on the edge of the city.', paint: 34, swatch: ['#ff9a5a', '#2a3a5a'],
    first: { backdrop: '#070a16', key: { colour: '#c8d4ff', power: 1.2, from: [-1.2, 4.0, 3.0] }, rims: [{ colour: '#ff8a4a', power: 1.2 }, { colour: '#6f8cff', power: 1.1 }], fill: { sky: '#4a5a98', ground: '#161a2a', power: 0.4 }, floor: { colour: '#8a9ad8', shadow: 0.42, wash: 0.4 } },
    last: { backdrop: '#1a1c38', key: { colour: '#ffe2c4', power: 1.9, from: [1.0, 3.0, 2.6] }, rims: [{ colour: '#ff9a5a', power: 2.8 }, { colour: '#ffb86a', power: 1.8 }], fill: { sky: '#7a7ac0', ground: '#4a2a1c', power: 0.5 }, floor: { colour: '#ffb07a', shadow: 0.48, wash: 0.6 } },
  },
]
export const SKETCH_PLACES: SceneDef[] = SKETCHED.flatMap((p) => Array.from({ length: SKETCH_STAGES }, (_, n) => ({
  id: `${p.id}@${n}`, name: p.name, line: p.line, paint: p.paint, on: {}, swatch: p.swatch, fire: p.fire, look: lightBetween(p.first, p.last, n / (SKETCH_STAGES - 1)),
})))

export const sceneById = (id: string | null | undefined) => (id ? SCENES.find((s) => s.id === id) ?? ARRIVALS.find((s) => s.id === id) ?? SKETCH_PLACES.find((s) => s.id === id) : undefined)

/** The scenes a stage can be given, in the order they are offered. */
export const scenesOn = (stage: StageKey) => SCENES.filter((s) => s.on[stage] !== undefined)

/** How a stage is lit with a scene on it: the scene's light over the stage's own. */
export function sceneLook(base: StageLook, scene: SceneDef | undefined): StageLook {
  if (!scene) return base
  return { ...base, ...scene.look, sun: scene.keepSun ? base.sun : undefined }
}

/**
 * Which scenes athletes may choose (Studio → Characters). Nothing is, until the owner switches it on; except a
 * stage's default, which the owner made everyone's from the start and can switch off.
 */
export type ReleasedScenes = Partial<Record<string, boolean>>

/** Having no scene, chosen on purpose: what a stage with a default is set to when someone wants its plain look. */
export const PLAIN_CHOICE = 'plain'

/**
 * What a stage shows until someone chooses otherwise (the owner's choice, 2026-11-25): the signature place of its
 * character; for Winter Wonderland, which has no place made for one character, the Christmas penthouse (his choice,
 * 2026-12-03). An assessment is always shown in the Aura stage's. A stage without one would show its plain look.
 */
export const DEFAULT_SCENE: Partial<Record<StageKey, string>> = { aura: 'outside', power: 'ring', 'power-light': 'ring-ink', iron: 'pit', winter: 'penthouse' }

export const isDefaultScene = (id: string) => Object.values(DEFAULT_SCENE).includes(id)
/** Every place is with athletes unless the owner switches it off (his choice, 2026-11-25). */
export const isSceneReleased = (id: string, released: ReleasedScenes) => released[id] !== false

/** The stage's default, unless the owner has switched it off. */
export function defaultSceneOn(stage: StageKey, released: ReleasedScenes): string | undefined {
  const id = DEFAULT_SCENE[stage]
  return id && isSceneReleased(id, released) ? id : undefined
}

/** The scene of every official assessment: the same for everyone, whatever they chose for themselves. */
export const officialScene = (released: ReleasedScenes) => defaultSceneOn('aura', released)

/**
 * The scene a stage shows for someone: the one they chose, if the stage has it and it has been released to them;
 * the plain look if they chose that; otherwise the stage's default.
 */
export function sceneFor(stage: StageKey, chosen: string | null | undefined, released: ReleasedScenes, admin: boolean): string | undefined {
  if (chosen === PLAIN_CHOICE) return undefined
  const scene = sceneById(chosen)
  if (scene && scene.on[stage] !== undefined && (admin || isSceneReleased(scene.id, released))) return scene.id
  return defaultSceneOn(stage, released)
}
