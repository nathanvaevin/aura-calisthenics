/**
 * The universes being sketched (the owner's third brief of the Master Pack, 2026-12-08; VISUALS.md §17), and the
 * four that exist, described the same way so they can be looked at side by side. Plain data and rules.
 *
 * A universe is described by its qualities, never by a kind of athlete: someone picks what they like the look of.
 * What it takes to reach a stage is the same real rule in every sketch (`STAGE_RULES`, read from the scoring by the
 * rules that already unlock an Aura); a universe only tells it in its own words. Nothing here is read by scoring,
 * and nothing here is listed for athletes: the lab (`UniverseLab.tsx`) is the owner's alone.
 */
import type { WornPiece } from '@/visual/wear'
import type { WorldSkin } from '@/visual/world/skins'
import { SKETCH_SKINS } from '@/visual/world/skins'
import { themeById } from '@/visual/aura/themes'
import { DEFAULT_SCENE, SKETCH_STAGES, stageKeyOf } from '@/visual/scenes'
import { MUSCLE_GLOW } from '@/theme/cast'
import { piecesOf } from '@/theme/wear'
import { say } from '@/theme/voice'
import { THEMES, UNIVERSES, type ThemeId, type UniverseId, type Unlock } from '@/theme/themes'

export const STAGES = SKETCH_STAGES

/** What reaching each stage takes, in every sketch: rules the scoring already answers. */
export const STAGE_RULES: Unlock[] = [{ kind: 'start' }, { kind: 'skills', count: 3 }, { kind: 'class', index: 2 }, { kind: 'class', index: 4 }]

export interface LabAura { id: string; name: string; line: string; colour: string }
export interface LabStage {
  name: string
  /** What the athlete sees on arriving. */
  moment: string
  /** The rule, and the universe's own way of saying it. */
  rule: Unlock
  telling: string
}
export interface LabKit { name: string; piece: WornPiece; /** The stage it is earned at. */ at: number }

export interface LabUniverse {
  id: string
  /** Being sketched, or with athletes today. */
  kind: 'sketch' | 'today'
  season?: boolean
  name: string
  line: string
  qualities: [string, string, string]
  /** How its character is drawn: a universe's build, and a treatment of it. */
  universe: UniverseId
  variant?: string
  /** The theme whose colours its screens take, where it has one. */
  theme?: ThemeId
  finish: { skin: string; hair: string; accent: string }
  glow: string
  /** Tokens laid over the page: its accent and its display type. */
  tokens: Record<string, string>
  auras: LabAura[]
  /** The place it stands in at a stage; `grows` says whether that place changes with progress. */
  place: (stage: number) => string | undefined
  grows: boolean
  kit: LabKit[]
  stages: LabStage[]
  voice: { morning: string; done: string; stop: string }
  skin?: WorldSkin
}

const aurasOf = (ids: string[]): LabAura[] => ids.map((id) => {
  const t = themeById[id]
  return { id, name: t.name, line: t.blurb, colour: t.palette[1] ?? t.palette[0] }
})
const type = (family: string, weight = '400', caps = 'none', tracking = '-0.012em') => ({ '--display': family, '--display-weight': weight, '--display-case': caps, '--display-tracking': tracking })
const SERIF = "'Instrument Serif', 'Iowan Old Style', Georgia, serif"
const NARROW = "'Barlow Condensed', 'Arial Narrow', sans-serif"
const POSTER = "'Anton', 'Arial Narrow', Impact, sans-serif"

const stagesOf = (rows: [name: string, moment: string, telling: string][]): LabStage[] => rows.map(([name, moment, telling], i) => ({ name, moment, telling, rule: STAGE_RULES[i] }))

export const SKETCHES: LabUniverse[] = [
  {
    id: 'ascension', kind: 'sketch', name: 'The Ascension', line: 'A mountain you climb into the light.', qualities: ['Height', 'Clarity', 'Ceremony'],
    universe: 'aura', variant: 'ascension', finish: { skin: '#b0a189', hair: '#c8b27a', accent: '#e8c46a' }, glow: '#ffb23f',
    tokens: { '--accent': '#f1cf86', '--accent-ink': '#1b1406', ...type(SERIF) },
    auras: aurasOf(['asc-0', 'asc-1', 'asc-2', 'asc-3']),
    place: (n) => `terrace@${n}`, grows: true,
    kit: [
      { name: 'Summit scarf', at: 1, piece: { file: 'scarf-long', main: '#f1ead8', trim: '#e0b85a', pattern: 'knit' } },
      { name: 'Climbing gloves', at: 2, piece: { file: 'gloves', main: '#efe6d0', trim: '#e0b85a', pattern: 'plain', covers: ['hands'] } },
      { name: 'Gilded wraps', at: 3, piece: { file: 'leg-warmers', main: '#e0b85a', trim: '#fff6dc', pattern: 'knit', covers: ['shins'] } },
    ],
    stages: stagesOf([
      ['The foot of the mountain', 'Before sunrise. The summit stands far above you.', 'Where every climb begins.'],
      ['First columns', 'Two columns stand on your terrace, and the summit is nearer.', 'Three skills held to the standard: your first three steps up.'],
      ['The colonnade', 'Day is breaking over a row of columns you raised.', 'Your Aura reaches Kindled. The air gets thinner here.'],
      ['Above the summit', 'The gate is closed overhead, the summit is under your feet, and the sun is up.', 'Your Aura reaches Luminous. There is nothing above you but sky.'],
    ]),
    voice: { morning: 'Higher today', done: 'Another step up', stop: 'Come down for today?' },
    skin: SKETCH_SKINS.ascension,
  },
  {
    id: 'grounded', kind: 'sketch', name: 'The Grounded', line: 'A grove that grows as you do.', qualities: ['Calm', 'Patience', 'Craft'],
    universe: 'aura', variant: 'grounded', finish: { skin: '#b98a66', hair: '#3a2a1c', accent: '#8fae6b' }, glow: '#ffb04a',
    tokens: { '--accent': '#b5d48a', '--accent-ink': '#10180a', ...type(SERIF, '400', 'none', '0'), '--display-style': 'italic' },
    auras: aurasOf(['gro-0', 'gro-1', 'gro-2', 'gro-3']),
    place: (n) => `grove@${n}`, grows: true,
    kit: [
      { name: 'Wool warmers', at: 1, piece: { file: 'leg-warmers', main: '#6a5a3e', trim: '#c9b88a', pattern: 'knit', covers: ['shins'] } },
      { name: 'Moss shawl', at: 2, piece: { file: 'shawl', main: '#566b3c', trim: '#d8cfa8', pattern: 'knit', covers: ['shoulders'] } },
      { name: 'Wrist cord', at: 3, piece: { file: 'ornament', main: '#8a5a34', trim: '#d8cfa8', pattern: 'knit' } },
    ],
    stages: stagesOf([
      ['A clearing', 'Bare ground under an old tree, and still water.', 'Where everything is planted.'],
      ['Moss and stone', 'Moss has taken the stones, and your cairn has its first of them.', 'Three skills, properly learned. Roots first.'],
      ['Lanterns', 'Lanterns are lit by the water. The wood has come closer.', 'Your Aura reaches Kindled. What you tended is holding.'],
      ['Old growth', 'The grove is full, the cairn stands tall, and the evening is gold.', 'Your Aura reaches Luminous. Nothing here was hurried.'],
    ]),
    voice: { morning: 'A slow start', done: 'Well tended', stop: 'Rest here for today?' },
    skin: SKETCH_SKINS.grounded,
  },
  {
    id: 'frontier', kind: 'sketch', name: 'The Frontier', line: 'An outpost at the edge of the map.', qualities: ['Curiosity', 'Distance', 'Discovery'],
    universe: 'aura', variant: 'frontier', finish: { skin: '#c49a74', hair: '#2a2f3a', accent: '#49c2b8' }, glow: '#ffb36a',
    tokens: { '--accent': '#6fdccf', '--accent-ink': '#04171a', ...type(NARROW, '700', 'uppercase', '0.02em') },
    auras: aurasOf(['fro-0', 'fro-1', 'fro-2', 'fro-3']),
    place: (n) => `outpost@${n}`, grows: true,
    kit: [
      { name: 'Trail beanie', at: 1, piece: { file: 'beanie', main: '#1f3a4a', trim: '#49c2b8', pattern: 'knit' } },
      { name: 'Trail boots', at: 2, piece: { file: 'boots', main: '#3a3230', trim: '#c9b79a', pattern: 'plain', covers: ['ankles'] } },
      { name: 'Signal scarf', at: 3, piece: { file: 'scarf', main: '#e0703a', trim: '#1f3a4a', pattern: 'stripes' } },
    ],
    stages: stagesOf([
      ['Base camp', 'A tent, a fire and dusk. Nothing on the horizon has a name yet.', 'Where every map starts: blank.'],
      ['First beacon', 'One table land is lit: somewhere you have been.', 'Three skills mastered: three places on the map.'],
      ['The star river', 'Night, and two beacons answering each other under the stars.', 'Your Aura reaches Kindled. You are a long way from camp.'],
      ['Uncharted', 'A third land shows before dawn. The map goes on.', 'Your Aura reaches Luminous. Past here nobody has drawn anything.'],
    ]),
    voice: { morning: 'New ground today', done: 'Ground covered', stop: 'Make camp here?' },
    skin: SKETCH_SKINS.frontier,
  },
  {
    id: 'phoenix', kind: 'sketch', name: 'The Phoenix', line: 'Burnt ground that comes back to life.', qualities: ['Resilience', 'Renewal', 'Fire'],
    universe: 'aura', variant: 'phoenix', finish: { skin: '#3a3136', hair: '#f08a3c', accent: '#ff7a3c' }, glow: '#ffd23f',
    tokens: { '--accent': '#ff8f4f', '--accent-ink': '#1c0a02', ...type(POSTER, '400', 'uppercase', '0.01em') },
    auras: aurasOf(['pho-0', 'pho-1', 'pho-2', 'pho-3']),
    place: (n) => `ashfield@${n}`, grows: true,
    kit: [
      { name: 'Ember scarf', at: 1, piece: { file: 'scarf-long', main: '#c8401e', trim: '#ffb04a', pattern: 'knit' } },
      { name: 'Char gloves', at: 2, piece: { file: 'gloves', main: '#231a1c', trim: '#ff7a3c', pattern: 'plain', covers: ['hands'] } },
      { name: 'Flame wraps', at: 3, piece: { file: 'leg-warmers', main: '#2a1c1c', trim: '#ff8a3c', pattern: 'stripes', covers: ['shins'] } },
    ],
    stages: stagesOf([
      ['The ashfield', 'Smoke, ash, and a stump with one green shoot.', 'Where you begin again. Everyone does, sometime.'],
      ['First green', 'Fireweed is coming up through the ash.', 'Three skills mastered: three sparks that caught.'],
      ['Leaves', 'The great tree has leaves again, and the sun is clear of the smoke.', 'Your Aura reaches Kindled. It did not go out.'],
      ['Reborn', 'A meadow where the ash was.', 'Your Aura reaches Luminous. What burned made room for this.'],
    ]),
    voice: { morning: 'Up again', done: 'Stronger than yesterday', stop: 'Bank the fire for today?' },
    skin: SKETCH_SKINS.phoenix,
  },
]

// ── The four that exist, told the same way ───────────────────────────────

const QUALITIES: Record<UniverseId, [string, string, string]> = {
  aura: ['Light', 'Precision', 'Calm'], power: ['Energy', 'Speed', 'Colour'], iron: ['Weight', 'Grit', 'Discipline'], winter: ['Season', 'Warmth', 'Play'],
}
/** Its own words, as the app says them today (`voice.ts`). */
const voiceOf = (v: UniverseId): LabUniverse['voice'] => ({ morning: say(v, 'home.greeting.morning'), done: say(v, 'workout.done'), stop: say(v, 'workout.quit.title') })
const THEME_OF: Record<UniverseId, ThemeId> = { aura: 'dark', power: 'power', iron: 'iron', winter: 'winter' }

/** Four of a universe's own Auras, from its first to its last: the steps it already has. */
function today(universe: UniverseId): LabUniverse {
  const u = UNIVERSES[universe], theme = THEME_OF[universe]
  const last = u.list.length - 1
  const forms = [0, Math.round(last / 3), Math.round((2 * last) / 3), last].map((i) => u.list[i])
  const scene = DEFAULT_SCENE[stageKeyOf(universe, THEMES[theme].variant)]
  return {
    id: universe, kind: 'today', season: universe === 'winter', name: universe === 'winter' ? 'Winter Wonderland' : u.name, line: u.character, qualities: QUALITIES[universe],
    universe, variant: THEMES[theme].variant, theme, finish: u.finishes[0], glow: MUSCLE_GLOW[universe], tokens: {},
    auras: forms.map((f) => ({ id: f.aura, name: f.name, line: f.line, colour: f.colour })),
    place: () => scene, grows: false,
    kit: universe === 'winter' ? piecesOf({}).map((piece) => ({ name: 'Santa hat', piece, at: 0 })) : [],
    stages: forms.map((f) => ({ name: f.name, moment: f.line, rule: f.unlock, telling: `Its ${u.forms === 'Aura' ? 'Aura' : u.forms.toLowerCase()} changes. Its place stays as it is.` })),
    voice: voiceOf(universe),
  }
}
export const TODAY: LabUniverse[] = (['aura', 'winter', 'power', 'iron'] as const).map(today)

export const LAB: LabUniverse[] = [...SKETCHES, ...TODAY]
export const labById = Object.fromEntries(LAB.map((u) => [u.id, u])) as Record<string, LabUniverse>
