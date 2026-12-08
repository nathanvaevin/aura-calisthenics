/**
 * The five visual themes, as data.
 *
 * A theme is how Aura looks and speaks to one athlete: colours and type
 * (tokens in src/styles/index.css, keyed by the theme id), a voice
 * (voice.ts), and a universe. A universe is what the theme shares with the
 * 3D side: which body the character has, how it is drawn, and the Aura forms
 * it can take. Aura Dark and Aura Light are two views of one universe, and
 * so are Goku and Goku Light; the second pair also changes the stage and the
 * drawing of the character (`variant`).
 *
 * Nothing here touches exercises, ratings, courses or assessments: a theme
 * is presentation only, and adding another is a new entry here, a block of
 * tokens, and a column of copy.
 */
import type { BuildId } from '@/visual/body/skeleton'

/** In the order they are offered (the owner's, with the names below, 2026-11-25). The id of a theme never changes: it is what an athlete's choice is stored as. */
/** `winter` is the seasonal one (Winter Wonderland, 2026-12): added last, held back while it was made, and with athletes since the owner said so (2026-12-08). */
export const THEME_IDS = ['dark', 'power', 'iron', 'winter', 'light', 'power-light'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const UNIVERSE_IDS = ['aura', 'power', 'iron', 'winter'] as const
export type UniverseId = (typeof UNIVERSE_IDS)[number]

export type VoiceId = 'aura' | 'power' | 'iron' | 'winter'

export interface AppTheme {
  id: ThemeId
  name: string
  /** One line in the theme's own voice, set in its own display type on the card. */
  line: string
  blurb: string
  scheme: 'dark' | 'light'
  universe: UniverseId
  /** Which rendition of its universe's character and stage it shows (`visual/styles.ts`). Unset: the universe's own. */
  variant?: 'light'
  voice: VoiceId
  /** Browser chrome colour. */
  chrome: string
  /** What the type and language are like, in a few words. */
  type: string
  tone: string
  /**
   * Opening its Character Studio, the camera goes once all the way round the character, to show the place it stands
   * in from every side (the owner's wish for Winter Wonderland, 2026-12-03). Not for someone who asked for less movement.
   */
  opens?: 'round'
}

export const THEMES: Record<ThemeId, AppTheme> = {
  dark: {
    id: 'dark', name: 'Aura Dark Mode', line: 'Discover what your body is truly capable of.',
    blurb: 'The original. Night, warm light and a serif that takes its time.',
    scheme: 'dark', universe: 'aura', voice: 'aura', chrome: '#08090b',
    type: 'Instrument Serif', tone: 'Thoughtful, human',
  },
  power: {
    id: 'power', name: 'Goku Dark Mode', line: 'Unlock your next form.',
    blurb: 'Storm dark, fire and embers. Every level is a new form.',
    scheme: 'dark', universe: 'power', voice: 'power', chrome: '#06080c',
    type: 'Barlow Condensed, italic', tone: 'Energetic, ambitious',
  },
  iron: {
    id: 'iron', name: 'Baki Mode', line: 'Strength is earned.',
    blurb: 'Ink, bone and red. Anatomy in hard light, and nothing given.',
    scheme: 'dark', universe: 'iron', voice: 'iron', chrome: '#0b0a09',
    type: 'Anton, capitals', tone: 'Direct, disciplined',
  },
  light: {
    id: 'light', name: 'Aura Light Mode', line: 'Your next level starts here.',
    blurb: 'The same Aura by daylight: warm paper, ink, and quieter colour.',
    scheme: 'light', universe: 'aura', voice: 'aura', chrome: '#f3f0e9',
    type: 'Instrument Serif', tone: 'Thoughtful, human',
  },
  'power-light': {
    id: 'power-light', name: 'Goku Light Mode', line: 'Unlock your next form.',
    blurb: 'The same fighter as ink on paper, under a red sun.',
    scheme: 'light', universe: 'power', variant: 'light', voice: 'power', chrome: '#e9e7e2',
    type: 'Barlow Condensed, italic', tone: 'Energetic, ambitious',
  },
  winter: {
    id: 'winter', name: 'Winter Wonderland', line: 'The cold is where it shows.',
    blurb: 'Deep night blue, frost and northern light. Eight winter Auras, and the body turns to ice with them.',
    scheme: 'dark', universe: 'winter', voice: 'winter', chrome: '#060a14', opens: 'round',
    type: 'Instrument Serif', tone: 'Quiet, bright, a little festive',
  },
}

/** The still picture of a theme's character, for where the 3D view is not loaded. */
export const posterOf = (theme: ThemeId, character: 'male' | 'female') =>
  `themes/${THEMES[theme].universe}${THEMES[theme].variant ? `-${THEMES[theme].variant}` : ''}-${character}.jpg`

export const isThemeId = (v: unknown): v is ThemeId => typeof v === 'string' && (THEME_IDS as readonly string[]).includes(v)

/** Official assessments are always shown this way, whatever the athlete chose. */
export const STANDARD_THEME: ThemeId = 'dark'

// ── Forms: the Aura variations of a universe ─────────────────────────────

/**
 * What an athlete has to have shown before a form is theirs. Unlocks only
 * read the scoring; they never feed back into it.
 */
export type Unlock =
  | { kind: 'start' }
  /** Reaching an Aura class (index into AURA_CLASSES). */
  | { kind: 'class'; index: number }
  /** Skills mastered, at any evidence tier. */
  | { kind: 'skills'; count: number }
  /** Skills verified by a coach or from video. */
  | { kind: 'verified'; count: number }

export interface Form {
  id: string
  name: string
  line: string
  /** The Aura theme that draws it (src/visual/aura/themes.ts). */
  aura: string
  unlock: Unlock
  /** Main colour, for chips and for hair that takes the colour of the form. */
  colour: string
}

export interface Finish {
  id: string
  name: string
  skin: string
  hair: string
  /** Wristbands, wraps, sash. */
  accent: string
}

export interface Universe {
  id: UniverseId
  name: string
  /** What the forms are called here. */
  forms: string
  /** One sentence on the character. */
  character: string
  build: BuildId
  list: Form[]
  finishes: Finish[]
}

export const UNIVERSES: Record<UniverseId, Universe> = {
  aura: {
    id: 'aura', name: 'Aura', forms: 'Aura',
    character: 'The Aura master character: calm, precise, made of light and stone.',
    build: 'aura',
    list: [
      { id: 'cosmic', name: 'Cosmic', line: 'Violet, blue, pink and orange. The standard Aura.', aura: 'cosmic', unlock: { kind: 'start' }, colour: '#9a6bff' },
      { id: 'signature', name: 'Signature', line: 'Six colours, one for each discipline.', aura: 'signature', unlock: { kind: 'skills', count: 3 }, colour: '#f2c46b' },
      { id: 'lunar', name: 'Lunar', line: 'Silver and white: a quiet, precise light.', aura: 'lunar', unlock: { kind: 'class', index: 1 }, colour: '#cfd8ec' },
      { id: 'solar', name: 'Solar', line: 'Warm gold. Radiant and bright.', aura: 'solar', unlock: { kind: 'class', index: 2 }, colour: '#ffd66b' },
      { id: 'ethereal', name: 'Ethereal', line: 'Soft light and slow particles.', aura: 'ethereal', unlock: { kind: 'verified', count: 1 }, colour: '#c8f4ec' },
      { id: 'electric', name: 'Electric', line: 'Arcs, sparks and fast pulses.', aura: 'electric', unlock: { kind: 'class', index: 4 }, colour: '#49c6ff' },
    ],
    finishes: [
      // The first is what everyone has until they choose another, and what an assessment shows (the owner's choice, 2026-11-25).
      { id: 'graphite', name: 'Graphite', skin: '#5b5d66', hair: '#3b3c44', accent: '#ecc77f' },
      { id: 'pearl', name: 'Pearl', skin: '#c6c6ce', hair: '#b9b9c2', accent: '#ecc77f' },
      { id: 'sand', name: 'Sand', skin: '#cdbfae', hair: '#b3a593', accent: '#ecc77f' },
    ],
  },
  power: {
    id: 'power', name: 'Goku', forms: 'Form',
    character: 'A hero drawn in ink and flat colour, with hair that takes the colour of the form.',
    build: 'power',
    list: [
      { id: 'ignition', name: 'Saiyan', line: 'Gold fire. Everyone starts here.', aura: 'ignition', unlock: { kind: 'start' }, colour: '#ffc21f' },
      { id: 'awakened', name: 'God', line: 'Jade fire. The work has started to show.', aura: 'awakened', unlock: { kind: 'skills', count: 3 }, colour: '#1fe0a0' },
      { id: 'ascended', name: 'Destruction', line: 'Violet, with the first lightning.', aura: 'ascended', unlock: { kind: 'class', index: 1 }, colour: '#a45cff' },
      { id: 'overdrive', name: 'Kaio-ken', line: 'Crimson and white lightning.', aura: 'overdrive', unlock: { kind: 'class', index: 3 }, colour: '#ff3355' },
      { id: 'transcendent', name: 'Ultra Instinct', line: 'Silver and still. Power that no longer needs to shout.', aura: 'transcendent', unlock: { kind: 'class', index: 5 }, colour: '#b9ccff' },
      { id: 'zeno', name: 'Zeno', line: 'The last form. A galaxy in the shape of a body.', aura: 'zeno', unlock: { kind: 'class', index: 7 }, colour: '#a97bff' },
    ],
    finishes: [
      { id: 'dawn', name: 'Dawn', skin: '#f2c9a3', hair: '#121215', accent: '#2a4585' },
      { id: 'dusk', name: 'Dusk', skin: '#cf9868', hair: '#121215', accent: '#2a4585' },
      { id: 'night', name: 'Night', skin: '#8a5c3d', hair: '#0d0d10', accent: '#34539c' },
    ],
  },
  iron: {
    id: 'iron', name: 'Baki', forms: 'State',
    character: 'A heavy, serious athlete. Every muscle is drawn, and the light is hard.',
    build: 'iron',
    list: [
      { id: 'pressure', name: 'Pressure', line: 'Heat off a working body. Nothing more.', aura: 'pressure', unlock: { kind: 'start' }, colour: '#d8cfc2' },
      { id: 'tempered', name: 'Tempered', line: 'Ember red. The floor answers each rep.', aura: 'tempered', unlock: { kind: 'skills', count: 3 }, colour: '#e0452e' },
      { id: 'forged', name: 'Forged', line: 'Molten orange and sparks.', aura: 'forged', unlock: { kind: 'class', index: 1 }, colour: '#ff7a24' },
      { id: 'unbroken', name: 'Unbroken', line: 'White-hot and still.', aura: 'unbroken', unlock: { kind: 'verified', count: 1 }, colour: '#fff1e6' },
      { id: 'apex', name: 'Apex', line: 'Red and white. Nothing held back.', aura: 'apex', unlock: { kind: 'class', index: 4 }, colour: '#ff1f2e' },
    ],
    finishes: [
      { id: 'bone', name: 'Bone', skin: '#d9c7b2', hair: '#17140f', accent: '#c8372d' },
      { id: 'bronze', name: 'Bronze', skin: '#a8754e', hair: '#120f0b', accent: '#e8e0d2' },
      { id: 'umber', name: 'Umber', skin: '#6a4630', hair: '#0d0b08', accent: '#c8372d' },
    ],
  },
  // Winter Wonderland: the Aura master character again (the same two files), under eight winter Auras. Each changes the body its own way.
  winter: {
    id: 'winter', name: 'Winter', forms: 'Aura',
    character: 'The Aura master character in winter: ice, snow and northern light, and a warm room to come back to.',
    build: 'aura',
    list: [
      { id: 'frostbite', name: 'Frostbite', line: 'Hard blue ice. The body crystallises.', aura: 'frostbite', unlock: { kind: 'start' }, colour: '#5fc4ff' },
      { id: 'snowstorm', name: 'Snowstorm', line: 'Snow on a turning wind, frost on the shoulders.', aura: 'snowstorm', unlock: { kind: 'start' }, colour: '#dbeeff' },
      { id: 'spirit', name: 'Christmas Spirit', line: 'Gold, red and green. A garland of lights.', aura: 'spirit', unlock: { kind: 'start' }, colour: '#ffcf6b' },
      { id: 'northern', name: 'Northern Lights', line: 'Green, violet and blue, flowing through you.', aura: 'northern', unlock: { kind: 'skills', count: 3 }, colour: '#6dffb0' },
      { id: 'crystal', name: 'Crystal Ice', line: 'A snow crystal grown arm by arm.', aura: 'crystal', unlock: { kind: 'class', index: 1 }, colour: '#a9e6ff' },
      { id: 'solstice', name: 'Winter Solstice', line: 'A low sun in its ring of ice.', aura: 'solstice', unlock: { kind: 'class', index: 2 }, colour: '#b9a6ff' },
      { id: 'blizzard', name: 'Blizzard', line: 'White and silver, driven flat.', aura: 'blizzard', unlock: { kind: 'class', index: 4 }, colour: '#f2f7ff' },
      { id: 'frozen-galaxy', name: 'Frozen Galaxy', line: 'A sky of ice in the shape of a body.', aura: 'frozen-galaxy', unlock: { kind: 'class', index: 6 }, colour: '#5f8cff' },
    ],
    finishes: [
      { id: 'glacier', name: 'Glacier', skin: '#8fa3b8', hair: '#5d6f84', accent: '#e8f4ff' },
      { id: 'snow', name: 'Snow', skin: '#dfe6ee', hair: '#c9d2dc', accent: '#c8372d' },
      { id: 'midnight', name: 'Midnight', skin: '#3a4763', hair: '#262f45', accent: '#9fdcff' },
    ],
  },
}

export const universeOf = (theme: ThemeId): Universe => UNIVERSES[THEMES[theme].universe]

export const formOf = (universe: UniverseId, id: string | undefined): Form => {
  const u = UNIVERSES[universe]
  return u.list.find((f) => f.id === id) ?? u.list[0]
}

export const finishOf = (universe: UniverseId, id: string | undefined): Finish => {
  const u = UNIVERSES[universe]
  return u.finishes.find((f) => f.id === id) ?? u.finishes[0]
}
