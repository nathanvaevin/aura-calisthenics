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
  // Added 2026-12-12 with the seven ideas taken up. Dusk in a park: amber lamps under a violet sky.
  circle: {
    kind: 'island',
    low: ['#ffb37a', '#8a4a78', '#2c2050'], high: ['#2a2058', '#100e30', '#04040f'],
    glow: '#ffc88a', stars: 0.7,
    rock: ['#8a7a80', '#2e2438'], top: ['#ffb86a', '#8a5a4a'],
    locked: '#5e5068', mist: '#3a2a4c', cloud: '#e6c8d8',
    key: '#ffe6c8', ambient: ['#c9b0e8', '#4a2a22'], goal: '#fff1c2',
  },
  // A hall under its lights: charcoal, white, one red.
  arena: {
    kind: 'island',
    low: ['#ff8a70', '#7a2630', '#22141e'], high: ['#2a1a26', '#100b14', '#040306'],
    glow: '#ffd0c0', stars: 0.15,
    rock: ['#8a8890', '#2a2228'], top: ['#f0ece8', '#a03a34'],
    locked: '#56505a', mist: '#2c1c24', cloud: '#e6d6d6',
    key: '#fff4ee', ambient: ['#e0d6e0', '#3a1c1c'], goal: '#ff5a4a',
  },
  // A painted yard at midday: yellow on blue.
  playground: {
    kind: 'island',
    low: ['#ffe6a0', '#8fc4f0', '#3f7ad0'], high: ['#3a78d0', '#1c4a9a', '#0c2460'],
    glow: '#fff0b0', stars: 0,
    rock: ['#8f9098', '#3a3c48'], top: ['#ffd23f', '#e8704a'],
    locked: '#6a7080', mist: '#9cc4f0', cloud: '#ffffff',
    key: '#fff6dc', ambient: ['#cfe4ff', '#5a4a2a'], goal: '#ffd23f',
  },
  // A stage in the dark: magenta and violet light, a gold cord.
  stage: {
    kind: 'island',
    low: ['#ff8ad8', '#7a2a9a', '#2a1048'], high: ['#2a1050', '#12082a', '#05030c'],
    glow: '#ffb0e6', stars: 0.35,
    rock: ['#7a6a8a', '#241a34'], top: ['#ff6ad0', '#7a3aa8'],
    locked: '#584a68', mist: '#3a1c4c', cloud: '#e8c8e8',
    key: '#fff0fa', ambient: ['#d8b0f0', '#3a1430'], goal: '#ffd27a',
  },
  // Stone in north light: marble, warm grey, a little gold.
  atelier: {
    kind: 'island',
    low: ['#f2e6d8', '#b8b0a8', '#6a625c'], high: ['#7a746e', '#3a3632', '#161412'],
    glow: '#fff2dc', stars: 0,
    rock: ['#d8d2c8', '#5a544e'], top: ['#f6f0e6', '#b8a890'],
    locked: '#8a847c', mist: '#a8a29a', cloud: '#ffffff',
    key: '#fffaf0', ambient: ['#e6e8ec', '#4a4038'], goal: '#e2c07a',
  },
  // A morning coming up: peach along the roofs, clear blue above.
  daybreak: {
    kind: 'island',
    low: ['#ffd9a0', '#f0a08a', '#6a8ac8'], high: ['#6ab8e8', '#2a5a9a', '#0c1c40'],
    glow: '#ffe6b8', stars: 0.2,
    rock: ['#a89a94', '#4a4250'], top: ['#ffcfa0', '#7fa86a'],
    locked: '#6a7088', mist: '#f0c8b8', cloud: '#fff4ea',
    key: '#fff2dc', ambient: ['#cfe0ff', '#5a3a30'], goal: '#ffd27a',
  },
  // A city before sunrise: navy roofs, orange along their edge.
  rooftops: {
    kind: 'island',
    low: ['#ff9a5a', '#8a3a5a', '#1c2450'], high: ['#1c2a5a', '#0c1230', '#04050f'],
    glow: '#ffb07a', stars: 0.5,
    rock: ['#5a6480', '#1a2038'], top: ['#ff9a5a', '#3a4a7a'],
    locked: '#4a5270', mist: '#2a3058', cloud: '#e8c0b0',
    key: '#ffe2c4', ambient: ['#a8b4f0', '#4a2414'], goal: '#5f8cff',
  },
}

export const skinOf = (universe: UniverseId): WorldSkin => SKINS[universe] ?? SKINS.aura!
