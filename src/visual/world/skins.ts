/**
 * How a world looks in each universe: plain data, like the Aura themes and the places.
 *
 * A world's shape comes from the skill tree (`src/domain/world.ts`); its look comes from here. A skin says what the
 * stones are (`kind`), their colours, the sky they hang in from the foot of the world to its top, and its light. A
 * new universe gets a world by adding a skin; a universe with none wears the Aura's.
 *
 * Painted by rule, as every place is: nothing is loaded, and nothing is taken from an existing work.
 */
import type { UniverseId } from '@/theme/themes'

export interface WorldSkin {
  /** What a stone is: a floating island of rock. Others (a planet, a training ground, a floe of ice) come with their universes. */
  kind: 'island'
  /** The sky at the foot of the world, from its horizon up; and at the top of the world, where the air has gone. */
  low: [string, string, string]
  high: [string, string, string]
  /** The light on the horizon at the foot of the world, and how many stars the top has (0 to 1). */
  glow: string
  stars: number
  /** Rock: where it meets the top, and at its point underneath. */
  rock: [string, string]
  /** What grows or lies on a stone, lit and in shade. */
  top: [string, string]
  /** A stone not yet open: what the others are multiplied by. */
  locked: string
  mist: string
  cloud: string
  /** The main light, and the light from the sky and from below. */
  key: string
  ambient: [string, string]
  /** What marks a destination the athlete set. */
  goal: string
}

export const SKINS: Partial<Record<UniverseId, WorldSkin>> = {
  aura: {
    kind: 'island',
    low: ['#f2a36b', '#8a4a78', '#241a48'],
    high: ['#2a1f5c', '#0f0d2e', '#04040f'],
    glow: '#ffb070', stars: 1,
    rock: ['#8f7f8f', '#3a3048'],
    top: ['#9cc98a', '#4f8a6a'],
    locked: '#5a5f86',
    mist: '#3a2a55', cloud: '#e9b4c0',
    key: '#ffe2c4', ambient: ['#c9b8ff', '#5a3a4a'],
    goal: '#fff1c9',
  },
  winter: {
    kind: 'island',
    low: ['#7fb6e8', '#2c4f8c', '#0b1634'],
    high: ['#14306a', '#070f2c', '#02040c'],
    glow: '#bfe6ff', stars: 1,
    rock: ['#9fb4cf', '#34466c'],
    top: ['#f4f9ff', '#a9c8ee'],
    locked: '#5d6f96',
    mist: '#1c2c52', cloud: '#dcecff',
    key: '#eaf4ff', ambient: ['#bcd6ff', '#33466e'],
    goal: '#ffffff',
  },
}

/** The skill world in the four universes being sketched (VISUALS.md §17): the same world, in each one's sky and stone. */
export const SKETCH_SKINS: Record<string, WorldSkin> = {
  ascension: {
    kind: 'island',
    low: ['#ffd9a0', '#8fa6e0', '#2a3a7a'], high: ['#3a5ab0', '#16245e', '#050a22'],
    glow: '#ffe2a8', stars: 0.5,
    rock: ['#d9d2c4', '#6a6a86'], top: ['#f4efe2', '#b9b4c6'],
    locked: '#6f7696', mist: '#3a4676', cloud: '#fff1dc',
    key: '#fff0d6', ambient: ['#cfdcff', '#6a5a4a'], goal: '#ffd58a',
  },
  grounded: {
    kind: 'island',
    low: ['#ffe2a8', '#9cc4a0', '#3a5a52'], high: ['#5a8a86', '#24443e', '#0a1614'],
    glow: '#ffe9b0', stars: 0.2,
    rock: ['#8a7a66', '#3a3228'], top: ['#9cd070', '#4f8a3a'],
    locked: '#5f6a56', mist: '#3a4a40', cloud: '#f2ecd6',
    key: '#fff0d0', ambient: ['#dcefd6', '#4a4026'], goal: '#fff1b8',
  },
  frontier: {
    kind: 'island',
    low: ['#ff9a5c', '#7a3a5a', '#1a1a40'], high: ['#141c4a', '#080c26', '#02030a'],
    glow: '#ffb07a', stars: 1,
    rock: ['#b0624a', '#4a2620'], top: ['#d98a5a', '#8a4a34'],
    locked: '#5a4a5a', mist: '#2a1c36', cloud: '#e9a68a',
    key: '#ffe2c9', ambient: ['#aab6f0', '#5a2c22'], goal: '#7ff0e0',
  },
  phoenix: {
    kind: 'island',
    low: ['#ffb04a', '#c0444a', '#3a1c34'], high: ['#4a2452', '#1c0c24', '#060308'],
    glow: '#ff9a4a', stars: 0.4,
    rock: ['#4a3e42', '#1a1416'], top: ['#e9a03c', '#8a5a2a'],
    locked: '#4a4046', mist: '#3a1c22', cloud: '#ffb48a',
    key: '#ffe2c0', ambient: ['#ffc0a8', '#4a1c14'], goal: '#fff0b0',
  },
  // Added 2026-12-12. A morning over water: sea-glass and pale sand.
  flow: {
    kind: 'island',
    low: ['#ffe6c9', '#8fd8d8', '#2f7a96'], high: ['#3f8fc0', '#17406a', '#061426'],
    glow: '#fff0d6', stars: 0.25,
    rock: ['#c9c2b0', '#4a6470'], top: ['#7fe0d0', '#3a9a9a'],
    locked: '#5f7a86', mist: '#2f5a70', cloud: '#f2fbff',
    key: '#fff6e6', ambient: ['#cff3ff', '#3a5a52'], goal: '#fff1c2',
  },
  // A lake at night: indigo, moon white, and lantern light for what is aimed at.
  stillness: {
    kind: 'island',
    low: ['#a8a6e0', '#4a4a96', '#1c1c4a'], high: ['#22245a', '#0c0d2a', '#030310'],
    glow: '#cfd0ff', stars: 1,
    rock: ['#8a8cb0', '#2a2c4a'], top: ['#c9d0f2', '#7a80b8'],
    locked: '#565a80', mist: '#22244a', cloud: '#c9ccf0',
    key: '#e6eaff', ambient: ['#b8c0ff', '#2a2440'], goal: '#ffd9a0',
  },
}

export const skinOf = (universe: UniverseId): WorldSkin => SKINS[universe] ?? SKINS.aura!
