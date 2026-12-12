/**
 * How each universe draws its character and lights its stage.
 *
 * Plain data, like the Aura themes: nothing here knows about a movement or
 * an exercise. The body (`build`) is a file of its own per universe, standing
 * on the shared skeleton, so one movement plays on every one of them.
 */
import type { BuildId } from './body/skeleton'
import type { UniverseId } from '@/theme/themes'
import type { WornPiece } from './wear'

export interface StageLook {
  backdrop: string
  /** The main light: colour, strength and where it stands relative to the subject. */
  key: { colour: string; power: number; from: [number, number, number] }
  rims: [{ colour: string; power: number }, { colour: string; power: number }]
  /** Soft light from above and below. */
  fill: { sky: string; ground: string; power: number }
  /** How much of the room the body mirrors. */
  room: number
  exposure: number
  /** The pool of light on the floor, and how dark the shadow in it is. */
  floor: { colour: string; shadow: number; wash?: number }
  /**
   * A light stage, like paper. An Aura is drawn on it as paint (colour laid
   * over the page) instead of as light, which a pale ground would swallow.
   */
  paint?: boolean
  /**
   * What stands behind the subject. On paper a flat disc, like a sun in a
   * print; `blaze` makes it a burning glow instead, for a dark stage. Radius
   * and height above the subject's middle, in metres. `follows`: it takes the
   * colour of the Aura while one is shown.
   */
  sun?: { colour: string; radius: number; lift: number; blaze?: boolean; follows?: boolean }
}

export interface CharacterStyle {
  universe: UniverseId
  build: BuildId
  /**
   * studio: modelled by light, like stone · cel: flat colour in two tones,
   * as drawn animation is · ink: three hard tones with hatching and the
   * muscle lines drawn in, as in manga.
   */
  shading: 'studio' | 'cel' | 'ink'
  /** Width of the drawn outline in metres. Zero: none. */
  outline: number
  outlineColour: string
  cloth: string
  roughness: number
  metalness: number
  /** The quiet light on the body's edge in the base state, and its colour. */
  rim: number
  rimColour: string
  /** Cel only: the tint of the shaded tone, and how black the deepest shadow is drawn (0: no third tone). */
  shadeTint?: [number, number, number]
  deep?: number
  /** Skin drawn nearer to this colour than to the finish: a figure in ink on paper keeps only a trace of its skin tone. */
  skinWash?: { colour: string; amount: number }
  /** Hair takes the colour of the Aura as it rises. */
  hairGlow: boolean
  /** How far the top of the head (hair included) stands above the head joint, as a share of body scale: what the camera leaves room for. */
  headroom: number
  stage: StageLook
  /** Other renditions of the same character, for a second theme on the same universe. Each lists only what differs. */
  variants?: Record<string, Partial<Omit<CharacterStyle, 'universe' | 'build' | 'variants'>>>
}

export const STYLES: Record<UniverseId, CharacterStyle> = {
  aura: {
    universe: 'aura', build: 'aura', shading: 'studio', outline: 0, outlineColour: '#000000',
    cloth: '#121216', roughness: 0.4, metalness: 0.32, rim: 0.22, rimColour: '#cfdaff', hairGlow: false, headroom: 0.22,
    stage: {
      backdrop: '#08090d',
      key: { colour: '#ffffff', power: 2.1, from: [1.6, 4.2, 3.2] },
      rims: [{ colour: '#b9c8ff', power: 1.5 }, { colour: '#d9ccff', power: 1.2 }],
      fill: { sky: '#dfe6ff', ground: '#14141c', power: 0.35 },
      room: 0.42, exposure: 1.05,
      floor: { colour: '#9ea8d9', shadow: 0.42 },
    },
    // Four universes being sketched, for the owner to judge (VISUALS.md §17): each a treatment of this same build, as
    // Winter Wonderland's is. No theme names one, so no athlete has them. The stage's own light hardly shows: each is
    // seen in its place (`SKETCH_PLACES`).
    variants: {
      // Marble and gilt: pale, polished, a warm edge.
      ascension: { cloth: '#1c1b26', roughness: 0.26, metalness: 0.22, rim: 0.42, rimColour: '#ffe2a8' },
      // Clay: matt and warm, nothing shining.
      grounded: { cloth: '#2c3826', roughness: 0.9, metalness: 0.02, rim: 0.16, rimColour: '#ffe9c2' },
      // Weathered and practical: canvas blue, a little sheen, a cool edge.
      frontier: { cloth: '#22344a', roughness: 0.6, metalness: 0.12, rim: 0.3, rimColour: '#8fe0d8' },
      // Obsidian: dark glass, with the fire on its edge and in its hair.
      phoenix: { cloth: '#1a1012', roughness: 0.3, metalness: 0.5, rim: 0.75, rimColour: '#ff8a4a', hairGlow: true },
      // Two more, added 2026-12-12. Wet stone: smooth and a little glossy, a sea-light on its edge.
      flow: { cloth: '#16343c', roughness: 0.34, metalness: 0.18, rim: 0.5, rimColour: '#9ff0e6' },
      // Porcelain by moonlight: pale, soft, hardly any shine, a cool edge.
      stillness: { cloth: '#23264a', roughness: 0.7, metalness: 0.04, rim: 0.34, rimColour: '#cfd6ff' },
      circle: { cloth: '#3a2430', roughness: 0.62, metalness: 0.06, rim: 0.5, rimColour: '#ffb86a' },
      arena: { cloth: '#1a1418', roughness: 0.36, metalness: 0.3, rim: 0.62, rimColour: '#ff6a5a' },
      playground: { cloth: '#234a86', roughness: 0.58, metalness: 0.04, rim: 0.46, rimColour: '#ffd95a' },
      stage: { cloth: '#2a1040', roughness: 0.4, metalness: 0.26, rim: 0.6, rimColour: '#ff7ad8' },
      atelier: { cloth: '#cfc5b6', roughness: 0.74, metalness: 0.02, rim: 0.4, rimColour: '#fff2dc' },
      daybreak: { cloth: '#4f86b8', roughness: 0.6, metalness: 0.04, rim: 0.5, rimColour: '#ffd0a8' },
      rooftops: { cloth: '#1c2c4a', roughness: 0.5, metalness: 0.12, rim: 0.6, rimColour: '#ff9a5a' },
    },
  },
  // Storm dark, lit from behind by fire: flat colour, a warm shade and black in the deepest shadow.
  power: {
    universe: 'power', build: 'power', shading: 'cel', outline: 0.0046, outlineColour: '#050506',
    cloth: '#e2552a', roughness: 1, metalness: 0, rim: 1.5, rimColour: '#ff8a2a', shadeTint: [0.56, 0.36, 0.32], deep: 0.9, hairGlow: true, headroom: 0.33,
    stage: {
      backdrop: '#06080c',
      key: { colour: '#f1f4ff', power: 2.2, from: [2.2, 3.6, 2.6] },
      rims: [{ colour: '#ff7a1a', power: 2.2 }, { colour: '#ffb347', power: 1.4 }],
      fill: { sky: '#8fa6c9', ground: '#1a0d06', power: 0.4 },
      room: 0, exposure: 1.0,
      floor: { colour: '#ff7a1a', shadow: 0.55, wash: 1.6 },
      sun: { colour: '#ff7d1f', radius: 1.5, lift: 0.5, blaze: true, follows: true },
    },
    variants: {
      // Ink on paper: black line, grey wash, one red and one blue. The stage is a sheet with a red sun on it.
      light: {
        outline: 0.0052, outlineColour: '#0d0d10', cloth: '#e0492b', rim: 0.12, rimColour: '#c4ddff', shadeTint: [0.5, 0.48, 0.66], deep: 0,
        skinWash: { colour: '#f1eee8', amount: 0.78 },
        stage: {
          backdrop: '#e9e7e2',
          key: { colour: '#ffffff', power: 2.4, from: [1.9, 4.0, 3.0] },
          rims: [{ colour: '#ffffff', power: 0.6 }, { colour: '#ffffff', power: 0.4 }],
          fill: { sky: '#ffffff', ground: '#b9b5ad', power: 0.6 },
          room: 0, exposure: 1.0,
          floor: { colour: '#17171b', shadow: 0.3, wash: 2.2 },
          paint: true,
          sun: { colour: '#e4502e', radius: 1.02, lift: 0.34 },
        },
      },
    },
  },
  iron: {
    universe: 'iron', build: 'iron', shading: 'ink', outline: 0.0034, outlineColour: '#050403',
    cloth: '#100e0c', roughness: 1, metalness: 0, rim: 0.12, rimColour: '#cfdaff', hairGlow: false, headroom: 0.22,
    stage: {
      backdrop: '#090807',
      key: { colour: '#fff1e2', power: 3.0, from: [2.7, 4.6, 1.5] },
      rims: [{ colour: '#ff5a3c', power: 0.9 }, { colour: '#e9e2d6', power: 0.35 }],
      fill: { sky: '#e9e2d6', ground: '#120c08', power: 0.14 },
      room: 0, exposure: 1.0,
      floor: { colour: '#b9a48e', shadow: 0.62 },
    },
  },
  // Winter: the Aura character by a cold blue light, as on a clear night over snow. A little smoother than stone, so ice and frost read on it.
  winter: {
    universe: 'winter', build: 'aura', shading: 'studio', outline: 0, outlineColour: '#000000',
    cloth: '#101622', roughness: 0.34, metalness: 0.36, rim: 0.3, rimColour: '#bfe6ff', hairGlow: false, headroom: 0.22,
    stage: {
      backdrop: '#060a14',
      key: { colour: '#f2f8ff', power: 2.1, from: [1.6, 4.2, 3.2] },
      rims: [{ colour: '#8fd0ff', power: 1.8 }, { colour: '#c9b8ff', power: 1.2 }],
      fill: { sky: '#cfe4ff', ground: '#0e1626', power: 0.36 },
      room: 0.42, exposure: 1.05,
      floor: { colour: '#9fd0ff', shadow: 0.42 },
    },
  },
}

/** What the athlete chose about the look: which universe, and the colours of its finish. */
export interface PerformerStyle {
  universe: UniverseId; variant?: string; skin?: string; hair?: string; accent?: string
  /** The place it stands in (`scenes.ts`). Left out: the stage's own plain look. */
  scene?: string
  /** What it has on (`wear.ts`). Left out: nothing but its own kit. */
  wear?: WornPiece[]
}

/** How a performer is drawn and staged: its universe's style, with the variant its theme asks for laid over it. */
export function styleOf(spec?: Pick<PerformerStyle, 'universe' | 'variant'>): CharacterStyle {
  const base = STYLES[spec?.universe ?? 'aura']
  const over = spec?.variant ? base.variants?.[spec.variant] : undefined
  return over ? { ...base, ...over } : base
}
