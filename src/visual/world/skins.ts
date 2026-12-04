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

export const skinOf = (universe: UniverseId): WorldSkin => SKINS[universe] ?? SKINS.aura!
