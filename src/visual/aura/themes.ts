/**
 * Aura themes.
 *
 * A theme is data: a palette, a rhythm, and a level for each effect
 * component. Nothing about a theme lives in the characters or the movements,
 * so a new theme (for an event, a challenge) is a new entry here and nothing
 * else. Intensity is not part of a theme: every theme runs from 0 to 1.
 */

export const COMPONENTS = ['shell', 'halo', 'rays', 'ribbons', 'motes', 'streams', 'rings', 'sparks', 'arcs'] as const
export type ComponentId = (typeof COMPONENTS)[number]

export const COMPONENT_LABEL: Record<ComponentId, string> = {
  shell: 'Glowing outline', halo: 'Energy field', rays: 'Light rays', ribbons: 'Light ribbons', motes: 'Particles',
  streams: 'Rising streams', rings: 'Ground rings', sparks: 'Sparks', arcs: 'Lightning',
}

/**
 * The sign of an activation: what stands behind the body when its Aura is let
 * go, one for each Aura, after its name. At rest an Aura is a glow; this is
 * the moment it shows what it is.
 */
export const SIGNS = ['none', 'galaxy', 'bolt', 'sun', 'aurora', 'pillar', 'wheel', 'eclipse', 'nimbus', 'sphere', 'pulse', 'ripple', 'steam', 'strike', 'blaze',
  // Winter: shards of ice thrown out and frozen · a six-armed snow crystal that grows · snow on a turning wind (manner 1: a blizzard, driven flat) · a garland of lights and a star · a low sun in its ring of ice.
  'frost', 'crystal', 'snow', 'hearth', 'solstice'] as const
export type SignId = (typeof SIGNS)[number]

/** How a winter Aura changes the body (`AuraTheme.frost`). The order is the shader's. */
export const FROSTS = ['crystal', 'rime', 'aurora', 'lights'] as const

export interface Activation {
  sign: SignId
  /** A second manner of the same sign, 0 to 1: the pillar as an eruption, the pulse in heavy beats, the ripple with a hard edge. */
  manner: number
  /** Which of the loose components join the burst. Nothing that is not named here shows at all: at rest an Aura is its outline and its field. */
  with: ComponentId[]
}

export interface AuraTheme {
  id: string
  name: string
  blurb: string
  /** The visual universe it belongs to (src/theme/themes.ts). Unset: the original Aura. */
  universe?: 'power' | 'iron' | 'winter'
  /** Up to six colours; the first is the body's own light. */
  palette: string[]
  /** Breaths per second, and how fast everything flows. */
  breath: number
  flow: number
  /** How strongly the body itself lights up at full intensity. */
  body: number
  /** The body itself becomes a night sky as the Aura rises: cloud in the second and fourth colours, stars in it. 0 to 1; unset: never. */
  cosmos?: number
  /**
   * Winter: what the body itself turns into as the Aura rises, and how its working muscles are drawn under it.
   * crystal: facets of ice with light in the cracks · rime: hoar frost settling, and glitter · aurora: bands of
   * light flowing through it · lights: small lights coming on, in the Aura's colours. `level`: how far, 0 to 1.
   */
  frost?: { kind: (typeof FROSTS)[number]; level: number }
  /** The colour its working muscles light up in, where that is not the universe's own. */
  muscle?: string
  /** Level of each component (0 leaves it out) and the intensity at which it starts to show. */
  shell: { level: number; from: number; reach: number; flame: number }
  halo: { level: number; from: number; size: number }
  rays: { level: number; from: number; count: number; sharp: number }
  ribbons: { level: number; from: number; count: number; turns: number; spread: number; width: number; speed: number; ripple: number }
  /** `fall`: they come down, as snow does, instead of rising (0 to 1). `flake`: drawn as six-armed flakes instead of points (0 to 1). */
  motes: { level: number; from: number; count: number; rise: number; size: number; swirl: number; twinkle: number; fall?: number; flake?: number }
  streams: { level: number; from: number; count: number; height: number }
  rings: { level: number; from: number; dashes: number; spin: number }
  sparks: { level: number; from: number; count: number; speed: number; crackle: number }
  arcs: { level: number; from: number; count: number }
  /** What its activation looks like. */
  act: Activation
}

const base: Omit<AuraTheme, 'id' | 'name' | 'blurb' | 'palette'> = {
  breath: 0.22, flow: 1, body: 0.7,
  shell: { level: 1, from: 0.03, reach: 1, flame: 0.25 },
  halo: { level: 1, from: 0.05, size: 1 },
  rays: { level: 0.6, from: 0.55, count: 9, sharp: 3 },
  ribbons: { level: 1, from: 0.2, count: 9, turns: 0.75, spread: 1, width: 0.15, speed: 1, ripple: 0.5 },
  motes: { level: 1, from: 0.08, count: 150, rise: 0.22, size: 1, swirl: 1, twinkle: 0.5 },
  streams: { level: 0.8, from: 0.4, count: 16, height: 1 },
  rings: { level: 1, from: 0.25, dashes: 36, spin: 0.25 },
  sparks: { level: 1, from: 0.7, count: 90, speed: 1, crackle: 0 },
  arcs: { level: 0, from: 1, count: 0 },
  act: { sign: 'none', manner: 0, with: ['rays', 'motes', 'rings', 'sparks'] },
}

type Patch = { [K in keyof typeof base]?: (typeof base)[K] extends object ? Partial<(typeof base)[K]> : (typeof base)[K] }

function theme(id: string, name: string, blurb: string, palette: string[], patch: Patch = {}): AuraTheme {
  const out = { id, name, blurb, palette, ...structuredClone(base) } as AuraTheme
  for (const [k, v] of Object.entries(patch)) {
    const key = k as keyof typeof base
    if (v && typeof v === 'object') Object.assign(out[key] as object, structuredClone(v))
    else (out as unknown as Record<string, unknown>)[key] = v
  }
  return out
}

export const THEMES: AuraTheme[] = [
  theme('cosmic', 'Cosmic', 'Flowing violet, blue, pink and orange. Expansive and atmospheric.', ['#9a6bff', '#3f9dff', '#ff5fcf', '#ff9a45', '#6a5cff'], {
    act: { sign: 'galaxy', manner: 0, with: ['motes'] },
  }),
  theme('electric', 'Electric', 'Sharp arcs, sparks and fast pulses.', ['#c9f6ff', '#49c6ff', '#6f7dff', '#ffffff'], {
    act: { sign: 'bolt', manner: 0, with: ['arcs', 'sparks', 'rings'] },
    breath: 0.55, flow: 2.2, body: 0.85,
    shell: { level: 1, reach: 0.7, flame: 0.05 },
    halo: { level: 0.55, size: 0.8 },
    rays: { level: 0.35, from: 0.7, count: 14, sharp: 7 },
    ribbons: { level: 0.7, count: 5, turns: 1.7, width: 0.028, speed: 2.6, spread: 0.8, ripple: 1.6 },
    motes: { level: 0.6, count: 90, rise: 0.6, size: 0.55, swirl: 2.4, twinkle: 1 },
    streams: { level: 0.4, count: 10, height: 0.7 },
    rings: { dashes: 64, spin: 1.4 },
    sparks: { count: 130, speed: 1.6, crackle: 1 },
    arcs: { level: 1, from: 0.12, count: 8 },
  }),
  theme('solar', 'Solar', 'Warm gold and orange. Radiant, bright, powerful.', ['#ffd66b', '#ff9b2f', '#fff1c2', '#ff6a21'], {
    act: { sign: 'sun', manner: 0, with: ['rays', 'motes'] },
    breath: 0.18, flow: 0.85, body: 0.9,
    shell: { level: 1, reach: 1.5, flame: 0.75 },
    halo: { level: 1.25, size: 1.2 },
    rays: { level: 1.15, from: 0.18, count: 12, sharp: 2.2 },
    ribbons: { level: 0.5, count: 4, turns: 0.45, width: 0.16, speed: 0.6, ripple: 0.3 },
    motes: { level: 1, count: 170, rise: 0.5, size: 0.9, swirl: 0.4, twinkle: 0.9 },
    streams: { level: 0.5, count: 10 },
    rings: { dashes: 0, spin: 0.1 },
  }),
  theme('ethereal', 'Ethereal', 'Soft flowing light and slow, elegant particles.', ['#c8f4ec', '#d9c9ff', '#ffffff', '#93d6ff'], {
    act: { sign: 'aurora', manner: 0, with: ['motes'] },
    breath: 0.12, flow: 0.4, body: 0.5,
    shell: { level: 0.7, reach: 1.2, flame: 0.1 },
    halo: { level: 0.9, size: 1.25 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0.75, count: 5, turns: 0.5, width: 0.22, speed: 0.4, spread: 1.15, ripple: 0.25 },
    motes: { level: 1.1, count: 240, rise: 0.1, size: 1.25, swirl: 0.5, twinkle: 0.7 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.5, dashes: 0, spin: 0.05 },
    sparks: { level: 0.35, count: 50, speed: 0.5 },
  }),
  theme('primal', 'Primal', 'Raw, organic energy with heavy pulses.', ['#ff3d4f', '#ff7b2b', '#b5122f', '#ffc56c'], {
    act: { sign: 'pillar', manner: 1, with: ['streams', 'sparks', 'rings'] },
    breath: 0.32, flow: 1.4, body: 0.8,
    shell: { level: 1.3, reach: 2.1, flame: 1 },
    halo: { level: 1, size: 0.95 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0.75, count: 7, turns: 0.6, width: 0.07, speed: 1.6, spread: 0.85, ripple: 1.4 },
    motes: { level: 1, count: 160, rise: 0.65, size: 0.8, swirl: 0.6, twinkle: 1 },
    streams: { level: 1.1, count: 22, height: 1.3 },
    rings: { level: 1.2, dashes: 0, spin: 0.2 },
    sparks: { count: 120, speed: 1.2, crackle: 0.25 },
  }),
  theme('signature', 'Signature', "Aura's own six colours, one for each discipline.", ['#f2c46b', '#78aeff', '#ff8463', '#b79dff', '#b5db68', '#56d6bc'], {
    act: { sign: 'wheel', manner: 0, with: ['motes', 'rings'] },
    body: 0.6,
    ribbons: { count: 6, turns: 0.9, width: 0.085 },
    rays: { level: 0.4 },
    rings: { dashes: 6, spin: 0.35 },
  }),
  theme('lunar', 'Lunar', 'Silver and white: a quiet, precise light.', ['#ffffff', '#cfd8ec', '#8f9ab5', '#e9eeff'], {
    act: { sign: 'eclipse', manner: 0, with: ['motes', 'rings'] },
    breath: 0.16, flow: 0.7, body: 0.65,
    shell: { level: 1.1, reach: 0.6, flame: 0 },
    halo: { level: 0.6, size: 0.9 },
    rays: { level: 0.3, from: 0.7, count: 16, sharp: 8 },
    ribbons: { level: 0.7, count: 6, turns: 1.1, width: 0.022, speed: 0.8, ripple: 0.2 },
    motes: { level: 0.9, count: 200, rise: 0.12, size: 0.5, swirl: 0.8, twinkle: 0.9 },
    streams: { level: 0.3, count: 8 },
    rings: { dashes: 90, spin: 0.15 },
    sparks: { count: 60, speed: 0.8 },
  }),

  // ── Goku: flame-like, tall, loud. One per form. ───────────────────
  { ...theme('ignition', 'Ignition', 'Gold fire, close to the body.', ['#ffd23a', '#ff9a1f', '#fff0a8', '#ff5a1f'], {
    act: { sign: 'blaze', manner: 0, with: ['arcs', 'streams', 'sparks', 'rings'] },
    breath: 0.4, flow: 1.6, body: 0.7,
    shell: { level: 1.2, reach: 1.1, flame: 1 },
    halo: { level: 0.7, size: 0.9 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.8, count: 120, rise: 0.8, size: 0.7, swirl: 0.3, twinkle: 1 },
    streams: { level: 1, from: 0.15, count: 18, height: 1.1 },
    rings: { level: 0.8, dashes: 0, spin: 0.2 },
    sparks: { count: 130, speed: 1.6, crackle: 0.6 },
    arcs: { level: 1, from: 0.1, count: 9 },
  }), universe: 'power' },
  { ...theme('awakened', 'Awakened', 'Jade fire that climbs well above the head.', ['#7dffcf', '#1fe0a0', '#eafff6', '#16b3d6'], {
    act: { sign: 'nimbus', manner: 0, with: ['streams', 'motes'] },
    breath: 0.42, flow: 1.8, body: 0.8,
    shell: { level: 1.3, reach: 1.3, flame: 1 },
    halo: { level: 0.8, size: 1 },
    rays: { level: 0.5, from: 0.5, count: 10, sharp: 4 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 150, rise: 0.9, size: 0.7, swirl: 0.3, twinkle: 1 },
    streams: { level: 1.2, from: 0.1, count: 24, height: 1.5 },
    rings: { level: 1, dashes: 0, spin: 0.25 },
    sparks: { count: 110, speed: 1.4 },
  }), universe: 'power' },
  { ...theme('ascended', 'Ascended', 'Violet and magenta, with the first lightning.', ['#d07bff', '#8a4dff', '#ff6be6', '#f3e1ff'], {
    act: { sign: 'sphere', manner: 0, with: ['arcs', 'sparks'] },
    breath: 0.46, flow: 2, body: 0.85,
    shell: { level: 1.3, reach: 1.4, flame: 1 },
    halo: { level: 0.9, size: 1.05 },
    rays: { level: 0.4, from: 0.6, count: 12, sharp: 5 },
    ribbons: { level: 0.5, count: 4, turns: 1.2, width: 0.05, speed: 2.2, ripple: 1.4 },
    motes: { level: 0.9, count: 150, rise: 0.9, size: 0.7, swirl: 0.6, twinkle: 1 },
    streams: { level: 1.1, from: 0.1, count: 22, height: 1.5 },
    rings: { level: 1, dashes: 24, spin: 0.8 },
    sparks: { count: 120, speed: 1.5, crackle: 0.5 },
    arcs: { level: 0.6, from: 0.3, count: 5 },
  }), universe: 'power' },
  { ...theme('overdrive', 'Overdrive', 'Crimson fire and white lightning, at full speed.', ['#ff3355', '#ff8a5c', '#ffffff', '#ff2bd6'], {
    act: { sign: 'pulse', manner: 0, with: ['arcs', 'sparks', 'streams'] },
    breath: 0.6, flow: 2.4, body: 0.9,
    shell: { level: 1.4, reach: 1.5, flame: 1 },
    halo: { level: 0.9, size: 1.05 },
    rays: { level: 0.5, from: 0.5, count: 14, sharp: 6 },
    ribbons: { level: 0.4, count: 4, turns: 1.6, width: 0.03, speed: 2.8, ripple: 1.8 },
    motes: { level: 0.9, count: 150, rise: 1, size: 0.65, swirl: 1.2, twinkle: 1 },
    streams: { level: 1.2, from: 0.1, count: 26, height: 1.6 },
    rings: { level: 1.1, dashes: 48, spin: 1.6 },
    sparks: { count: 140, speed: 1.8, crackle: 1 },
    arcs: { level: 1, from: 0.1, count: 10 },
  }), universe: 'power' },
  { ...theme('transcendent', 'Transcendent', 'Silver and blue-white, and quiet: power that no longer needs to shout.', ['#dfe8ff', '#8fb0ff', '#ffffff', '#5f86ea', '#c3cfe8'], {
    act: { sign: 'ripple', manner: 0, with: ['motes'] },
    breath: 0.14, flow: 0.8, body: 1,
    shell: { level: 1.2, reach: 1.2, flame: 0.5 },
    halo: { level: 1.4, size: 1.4 },
    rays: { level: 1.2, from: 0.15, count: 16, sharp: 3 },
    ribbons: { level: 0.7, count: 5, turns: 0.6, width: 0.12, speed: 0.6, ripple: 0.3 },
    motes: { level: 1.1, count: 260, rise: 0.2, size: 1, swirl: 0.5, twinkle: 0.8 },
    streams: { level: 0.8, count: 18, height: 1.3 },
    rings: { level: 1, dashes: 48, spin: 0.2 },
    sparks: { count: 90, speed: 0.8 },
  }), universe: 'power' },

  // The last form: no flame at all. The body turns into a piece of night sky, and stars drift round it.
  { ...theme('zeno', 'Zeno', 'A galaxy in the shape of a body: violet cloud, stars, and a white edge.', ['#efe6ff', '#7a4dff', '#ffffff', '#ff6fd0', '#5f8cff'], {
    act: { sign: 'galaxy', manner: 1, with: ['motes'] },
    breath: 0.1, flow: 0.6, body: 0.3,
    shell: { level: 0.55, reach: 1.5, flame: 0.15 },
    halo: { level: 0.8, size: 1.5 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1.6, count: 260, rise: 0.12, size: 1.25, swirl: 0.35, twinkle: 1.6 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.7, dashes: 64, spin: 0.1 },
    sparks: { count: 60, speed: 0.4 },
  }), universe: 'power', cosmos: 1 },

  // ── Baki: restrained. Heat, steam and the ground; no rays, no ribbons. ──
  { ...theme('pressure', 'Pressure', 'Heat coming off a body at work. Pale steam, close to the skin.', ['#e9e2d6', '#b8ada0', '#8a8078', '#ffffff'], {
    act: { sign: 'steam', manner: 0, with: ['streams'] },
    breath: 0.26, flow: 0.9, body: 0.35,
    shell: { level: 0.8, reach: 0.5, flame: 0.35 },
    halo: { level: 0.25, size: 0.7 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.4, count: 60, rise: 0.5, size: 0.6, swirl: 0.2, twinkle: 0.2 },
    streams: { level: 1, from: 0.1, count: 14, height: 1.2 },
    rings: { level: 0.6, dashes: 0, spin: 0 },
    sparks: { level: 0, from: 1 },
  }), universe: 'iron' },
  { ...theme('tempered', 'Tempered', 'Ember red under the skin. The floor answers each rep.', ['#ff5a3c', '#c2281c', '#ffb08a', '#7a1410'], {
    act: { sign: 'steam', manner: 1, with: ['rings', 'sparks'] },
    breath: 0.28, flow: 1, body: 0.5,
    shell: { level: 0.9, reach: 0.8, flame: 0.6 },
    halo: { level: 0.3, size: 0.75 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.5, count: 70, rise: 0.6, size: 0.6, swirl: 0.2, twinkle: 0.4 },
    streams: { level: 1.1, from: 0.1, count: 16, height: 1.2 },
    rings: { level: 1, dashes: 0, spin: 0 },
    sparks: { level: 0.5, count: 50, speed: 1 },
  }), universe: 'iron' },
  { ...theme('forged', 'Forged', 'Molten orange and flying sparks.', ['#ff8a2b', '#ff3d1f', '#ffd9a0', '#a31a0c'], {
    act: { sign: 'strike', manner: 0, with: ['sparks', 'rings'] },
    breath: 0.3, flow: 1.2, body: 0.6,
    shell: { level: 1, reach: 1.1, flame: 0.8 },
    halo: { level: 0.35, size: 0.8 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.7, count: 100, rise: 0.9, size: 0.55, swirl: 0.3, twinkle: 0.8 },
    streams: { level: 1.1, from: 0.1, count: 18, height: 1.3 },
    rings: { level: 1.1, dashes: 0, spin: 0 },
    sparks: { level: 1, from: 0.3, count: 110, speed: 1.4, crackle: 0.2 },
  }), universe: 'iron' },
  { ...theme('unbroken', 'Unbroken', 'White-hot and still. A hard edge of light.', ['#ffffff', '#ffe9dc', '#ff6b4a', '#c9c2ba'], {
    act: { sign: 'ripple', manner: 1, with: ['rings'] },
    breath: 0.2, flow: 0.8, body: 0.75,
    shell: { level: 1.3, reach: 0.7, flame: 0.2 },
    halo: { level: 0.4, size: 0.8 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.5, count: 80, rise: 0.4, size: 0.5, swirl: 0.2, twinkle: 0.5 },
    streams: { level: 0.9, from: 0.1, count: 14, height: 1.1 },
    rings: { level: 1.3, dashes: 0, spin: 0 },
    sparks: { level: 0.6, count: 60, speed: 1 },
  }), universe: 'iron' },
  { ...theme('apex', 'Apex', 'Red and white, in heavy beats. Nothing held back.', ['#ff1f2e', '#ffffff', '#8f0a14', '#ff7a66'], {
    act: { sign: 'pulse', manner: 1, with: ['streams', 'sparks', 'rings'] },
    breath: 0.34, flow: 1.5, body: 0.8,
    shell: { level: 1.4, reach: 1.5, flame: 1 },
    halo: { level: 0.45, size: 0.85 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.7, count: 110, rise: 0.9, size: 0.6, swirl: 0.3, twinkle: 0.8 },
    streams: { level: 1.2, from: 0.1, count: 24, height: 1.4 },
    rings: { level: 1.4, dashes: 0, spin: 0 },
    sparks: { level: 1, from: 0.3, count: 120, speed: 1.4, crackle: 0.3 },
    arcs: { level: 0.4, from: 0.6, count: 3 },
  }), universe: 'iron' },

  // ── Winter Wonderland: ice, snow, the northern sky and a warm room. One per form; each changes the body its own way. ──
  { ...theme('frostbite', 'Frostbite', 'Hard blue ice. Shards thrown out and frozen where they stop.', ['#9fe8ff', '#2f9dff', '#ffffff', '#0b4fd6'], {
    act: { sign: 'frost', manner: 0, with: ['sparks', 'rings'] },
    breath: 0.3, flow: 1.3, body: 0.75,
    shell: { level: 1.2, reach: 0.7, flame: 0.1 },
    halo: { level: 0.7, size: 0.9 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.7, count: 120, rise: 0.3, size: 0.7, swirl: 0.6, twinkle: 1, flake: 0.4 },
    streams: { level: 0, from: 1 },
    rings: { level: 1.1, dashes: 6, spin: 0.1 },
    sparks: { count: 130, speed: 1.5, crackle: 0.2 },
  }), universe: 'winter', frost: { kind: 'crystal', level: 1 } },
  { ...theme('northern', 'Northern Lights', 'Green, violet and blue, hung in curtains across the dark.', ['#7dffb2', '#39d6c8', '#a56bff', '#4f8dff', '#e8fff4'], {
    act: { sign: 'aurora', manner: 1, with: ['motes'] },
    breath: 0.12, flow: 0.5, body: 0.55,
    shell: { level: 0.8, reach: 1.3, flame: 0.1 },
    halo: { level: 1, size: 1.3 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 200, rise: 0.1, size: 0.9, swirl: 0.4, twinkle: 0.9 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.5, dashes: 0, spin: 0.05 },
    sparks: { level: 0.3, count: 50, speed: 0.5 },
  }), universe: 'winter', frost: { kind: 'aurora', level: 0.85 } },
  { ...theme('snowstorm', 'Snowstorm', 'Snow on a turning wind, and frost settling on the shoulders.', ['#f4faff', '#bfe0ff', '#8fb8e8', '#ffffff'], {
    act: { sign: 'snow', manner: 0, with: ['motes'] },
    breath: 0.2, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 0.9, flame: 0.1 },
    halo: { level: 0.8, size: 1.1 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1.4, count: 260, rise: 0.22, size: 1.5, swirl: 1.6, twinkle: 0.3, fall: 1, flake: 1 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.6, dashes: 0, spin: 0.1 },
    sparks: { level: 0, from: 1 },
  }), universe: 'winter', frost: { kind: 'rime', level: 0.75 } },
  { ...theme('crystal', 'Crystal Ice', 'A snow crystal grown arm by arm, clear and exact.', ['#d8f6ff', '#7fd6ff', '#b9a6ff', '#ffffff'], {
    act: { sign: 'crystal', manner: 0, with: ['rays', 'rings'] },
    breath: 0.16, flow: 0.7, body: 0.7,
    shell: { level: 1.1, reach: 0.6, flame: 0 },
    halo: { level: 0.6, size: 0.9 },
    rays: { level: 0.5, from: 0.5, count: 6, sharp: 9 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 0.8, count: 160, rise: 0.12, size: 0.8, swirl: 0.5, twinkle: 1, flake: 1 },
    streams: { level: 0, from: 1 },
    rings: { dashes: 6, spin: 0.08 },
    sparks: { count: 60, speed: 0.8 },
  }), universe: 'winter', frost: { kind: 'crystal', level: 0.9 } },
  { ...theme('spirit', 'Christmas Spirit', 'Gold, red and green. A garland of lights, and a warm room behind it.', ['#ffd27a', '#e8343a', '#2fae62', '#fff3d6'], {
    act: { sign: 'hearth', manner: 0, with: ['motes', 'sparks'] },
    breath: 0.18, flow: 0.8, body: 0.6,
    shell: { level: 0.9, reach: 1.1, flame: 0.3 },
    halo: { level: 1.1, size: 1.15 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 170, rise: 0.25, size: 0.9, swirl: 0.5, twinkle: 1.2 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.7, dashes: 12, spin: 0.2 },
    sparks: { level: 0.7, count: 70, speed: 0.8 },
  }), universe: 'winter', frost: { kind: 'lights', level: 1 }, muscle: '#ffae3d' },
  { ...theme('frozen-galaxy', 'Frozen Galaxy', 'Deep blue and white. A sky of ice, in the shape of a body.', ['#e6f1ff', '#2a5bd6', '#ffffff', '#7fd0ff', '#5a3fd0'], {
    act: { sign: 'galaxy', manner: 1, with: ['motes'] },
    breath: 0.1, flow: 0.6, body: 0.35,
    shell: { level: 0.6, reach: 1.4, flame: 0.1 },
    halo: { level: 0.8, size: 1.4 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1.5, count: 260, rise: 0.1, size: 1.2, swirl: 0.35, twinkle: 1.6, flake: 0.6 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.7, dashes: 64, spin: 0.1 },
    sparks: { count: 60, speed: 0.4 },
  }), universe: 'winter', cosmos: 0.92 },
  { ...theme('blizzard', 'Blizzard', 'White and silver, driven flat. Nothing stands still in it.', ['#ffffff', '#dfe8f2', '#a9b8c8', '#f2f7ff'], {
    act: { sign: 'snow', manner: 1, with: ['motes', 'sparks'] },
    breath: 0.5, flow: 2.2, body: 0.85,
    shell: { level: 1.3, reach: 1.2, flame: 0.4 },
    halo: { level: 0.9, size: 1.1 },
    rays: { level: 0, from: 1 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1.6, count: 260, rise: 0.7, size: 1.2, swirl: 3.4, twinkle: 0.2, fall: 1, flake: 0.7 },
    streams: { level: 0, from: 1 },
    rings: { level: 1, dashes: 0, spin: 0.6 },
    sparks: { count: 140, speed: 1.9, crackle: 0.4 },
  }), universe: 'winter', frost: { kind: 'rime', level: 1 } },
  { ...theme('solstice', 'Winter Solstice', 'Violet and blue under a low sun in its ring of ice. The longest night, and the turn of it.', ['#c9b8ff', '#6f6bff', '#ffd9f2', '#3fa0ff', '#f4eeff'], {
    act: { sign: 'solstice', manner: 0, with: ['motes', 'rings'] },
    breath: 0.1, flow: 0.45, body: 0.6,
    shell: { level: 0.9, reach: 1.2, flame: 0.1 },
    halo: { level: 1.1, size: 1.3 },
    rays: { level: 0.4, from: 0.6, count: 8, sharp: 5 },
    ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 220, rise: 0.08, size: 1.1, swirl: 0.3, twinkle: 1.2, flake: 0.3 },
    streams: { level: 0, from: 1 },
    rings: { level: 0.9, dashes: 90, spin: 0.06 },
    sparks: { level: 0.3, count: 40, speed: 0.4 },
  }), universe: 'winter', frost: { kind: 'aurora', level: 0.6 } },
]

/**
 * The Auras of four universes being sketched (VISUALS.md §17): four each, one for each stage of an athlete's way
 * through it, so the Aura grows as the place does. For the owner to judge. They are not in `THEMES`, so no form names
 * one, the Studio does not list them and no athlete can wear one; a stage shows one only when it is asked for by id.
 * Each uses a sign that exists: a universe that is built in full would get signs of its own.
 */
export const SKETCH_AURAS: AuraTheme[] = [
  // ── The Ascension: light that gets higher and cleaner. Gold, white, and the blue of thin air. ──
  theme('asc-0', 'First Light', 'A thin gold line before the sun is up.', ['#ffe9c2', '#ffd08a', '#ffffff', '#9fc2ff'], {
    act: { sign: 'nimbus', manner: 0, with: ['motes'] },
    breath: 0.14, flow: 0.6, body: 0.45,
    shell: { level: 0.8, reach: 0.6, flame: 0 }, halo: { level: 0.6, size: 0.85 },
    rays: { level: 0.25, from: 0.6, count: 8, sharp: 7 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.7, count: 110, rise: 0.14, size: 0.6, swirl: 0.3, twinkle: 0.8 },
    streams: { level: 0, from: 1 }, rings: { level: 0.6, dashes: 0, spin: 0.05 }, sparks: { level: 0.3, count: 40, speed: 0.5 },
  }),
  theme('asc-1', 'Gilded', 'Gold, standing up in a column.', ['#ffd66b', '#ffb53f', '#fff4d2', '#ffe9a8'], {
    act: { sign: 'pillar', manner: 0, with: ['streams', 'motes'] },
    breath: 0.16, flow: 0.8, body: 0.7,
    shell: { level: 1, reach: 1.0, flame: 0.2 }, halo: { level: 0.9, size: 1 },
    rays: { level: 0.6, from: 0.4, count: 10, sharp: 5 }, ribbons: { level: 0.4, count: 3, turns: 0.4, width: 0.05, speed: 0.6, ripple: 0.2 },
    motes: { level: 1, count: 160, rise: 0.4, size: 0.7, swirl: 0.3, twinkle: 0.9 },
    streams: { level: 0.9, count: 18, height: 1.3 }, rings: { level: 0.9, dashes: 12, spin: 0.12 }, sparks: { level: 0.5, count: 60, speed: 0.8 },
  }),
  theme('asc-2', 'Zenith', 'White gold at noon, rays in every direction.', ['#fff6dc', '#ffd66b', '#ffffff', '#8fb8ff', '#ffe9a8'], {
    act: { sign: 'sun', manner: 0, with: ['rays', 'motes'] },
    breath: 0.16, flow: 0.9, body: 0.9,
    shell: { level: 1.1, reach: 1.4, flame: 0.4 }, halo: { level: 1.2, size: 1.2 },
    rays: { level: 1.2, from: 0.15, count: 14, sharp: 3 }, ribbons: { level: 0.5, count: 4, turns: 0.5, width: 0.1, speed: 0.6, ripple: 0.3 },
    motes: { level: 1, count: 190, rise: 0.5, size: 0.8, swirl: 0.4, twinkle: 1 },
    streams: { level: 0.6, count: 12 }, rings: { level: 1, dashes: 24, spin: 0.15 },
  }),
  theme('asc-3', 'Crown', 'A ring of white fire, and the sky behind it.', ['#ffffff', '#ffe9a8', '#9fc2ff', '#ffd66b', '#e9f0ff'], {
    act: { sign: 'eclipse', manner: 0, with: ['rays', 'motes', 'rings'] },
    breath: 0.12, flow: 0.7, body: 1,
    shell: { level: 1.2, reach: 1.1, flame: 0.1 }, halo: { level: 1.4, size: 1.35 },
    rays: { level: 1, from: 0.1, count: 18, sharp: 8 }, ribbons: { level: 0.7, count: 6, turns: 1.0, width: 0.03, speed: 0.8, ripple: 0.2 },
    motes: { level: 1.2, count: 240, rise: 0.3, size: 0.6, swirl: 0.8, twinkle: 1.1 },
    streams: { level: 0.5, count: 10 }, rings: { level: 1.2, dashes: 90, spin: 0.2 }, sparks: { count: 80, speed: 0.9 },
  }),

  // ── The Grounded: slow, near the ground, alive. Leaf green, pollen, evening gold. ──
  theme('gro-0', 'Seed', 'Hardly more than warmth. Pollen on still air.', ['#d6e8b0', '#9cc46a', '#fff3cf', '#6f9a58'], {
    act: { sign: 'ripple', manner: 0, with: ['motes'] },
    breath: 0.1, flow: 0.35, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.05 }, halo: { level: 0.7, size: 1.0 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 120, rise: 0.06, size: 1.0, swirl: 0.3, twinkle: 0.5 },
    streams: { level: 0, from: 1 }, rings: { level: 0.8, dashes: 0, spin: 0.04 }, sparks: { level: 0, from: 1 },
  }),
  theme('gro-1', 'Root', 'Green rising from the ground, like sap.', ['#a8dc7a', '#5aa05a', '#ffe9a0', '#3a7a4a'], {
    act: { sign: 'ripple', manner: 1, with: ['rings', 'streams'] },
    breath: 0.11, flow: 0.45, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.1 }, halo: { level: 0.85, size: 1.05 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.5, count: 4, turns: 0.9, width: 0.05, speed: 0.4, spread: 0.8, ripple: 0.3 },
    motes: { level: 1, count: 160, rise: 0.12, size: 1.0, swirl: 0.4, twinkle: 0.6 },
    streams: { level: 0.7, count: 14, height: 0.8 }, rings: { level: 1.1, dashes: 0, spin: 0.05 }, sparks: { level: 0, from: 1 },
  }),
  theme('gro-2', 'Canopy', 'Vines of light, and leaves moving in it.', ['#b8f08a', '#4fb86a', '#ffe9a0', '#2f8f6a', '#e9ffd0'], {
    act: { sign: 'aurora', manner: 0, with: ['motes'] },
    breath: 0.11, flow: 0.5, body: 0.6,
    shell: { level: 0.9, reach: 1.2, flame: 0.15 }, halo: { level: 1.0, size: 1.2 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.9, count: 6, turns: 1.2, width: 0.06, speed: 0.45, spread: 1.1, ripple: 0.4 },
    motes: { level: 1.2, count: 220, rise: 0.1, size: 1.2, swirl: 0.6, twinkle: 0.7 },
    streams: { level: 0.4, count: 10 }, rings: { level: 0.9, dashes: 0, spin: 0.05 }, sparks: { level: 0.2, count: 30, speed: 0.4 },
  }),
  theme('gro-3', 'Old Growth', 'Evening gold through green. Wide, warm and in no hurry.', ['#fff1b8', '#ffc45a', '#9be07a', '#3f9f6f', '#ffffff'], {
    act: { sign: 'sphere', manner: 0, with: ['motes', 'rings'] },
    breath: 0.09, flow: 0.4, body: 0.75,
    shell: { level: 1, reach: 1.4, flame: 0.15 }, halo: { level: 1.4, size: 1.45 },
    rays: { level: 0.5, from: 0.5, count: 7, sharp: 2 }, ribbons: { level: 0.8, count: 5, turns: 0.8, width: 0.12, speed: 0.35, spread: 1.2, ripple: 0.3 },
    motes: { level: 1.4, count: 260, rise: 0.08, size: 1.3, swirl: 0.5, twinkle: 0.9 },
    streams: { level: 0.3, count: 8 }, rings: { level: 1, dashes: 0, spin: 0.04 }, sparks: { level: 0.2, count: 30, speed: 0.4 },
  }),

  // ── The Frontier: quick and curious. Teal, amber, starlight; and at the end, the night sky itself. ──
  theme('fro-0', 'Signal', 'One bright thing in the dark, looking for more.', ['#bff4ea', '#49c2b8', '#ffcf8a', '#ffffff'], {
    act: { sign: 'pulse', manner: 0, with: ['sparks'] },
    breath: 0.3, flow: 1.2, body: 0.5,
    shell: { level: 0.8, reach: 0.6, flame: 0.1 }, halo: { level: 0.5, size: 0.8 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.4, size: 0.6, swirl: 1.2, twinkle: 1 },
    streams: { level: 0, from: 1 }, rings: { level: 0.6, dashes: 4, spin: 0.5 }, sparks: { level: 1, from: 0.2, count: 90, speed: 1.3, crackle: 0.3 },
  }),
  theme('fro-1', 'Compass', 'A rose of light on the ground, turning to find north.', ['#8fe8ff', '#3f9dff', '#ffb65a', '#e9fbff'], {
    act: { sign: 'wheel', manner: 0, with: ['rings', 'motes'] },
    breath: 0.24, flow: 1.1, body: 0.6,
    shell: { level: 0.9, reach: 0.8, flame: 0.1 }, halo: { level: 0.7, size: 0.95 },
    rays: { level: 0.5, from: 0.4, count: 8, sharp: 9 }, ribbons: { level: 0.6, count: 4, turns: 1.3, width: 0.03, speed: 1.4, ripple: 0.6 },
    motes: { level: 0.8, count: 130, rise: 0.3, size: 0.6, swirl: 1.6, twinkle: 1 },
    streams: { level: 0.3, count: 8 }, rings: { level: 1.3, dashes: 8, spin: 0.6 }, sparks: { level: 0.7, count: 70, speed: 1.1 },
  }),
  theme('fro-2', 'Northstar', 'White, sharp and steady: something to steer by.', ['#ffffff', '#bcd8ff', '#7fe0d8', '#ffd9a0'], {
    act: { sign: 'bolt', manner: 0, with: ['rays', 'sparks'] },
    breath: 0.2, flow: 1.0, body: 0.8,
    shell: { level: 1.1, reach: 0.7, flame: 0 }, halo: { level: 0.9, size: 1.0 },
    rays: { level: 1.2, from: 0.15, count: 8, sharp: 10 }, ribbons: { level: 0.6, count: 5, turns: 1.5, width: 0.025, speed: 1.6, ripple: 0.4 },
    motes: { level: 1, count: 190, rise: 0.2, size: 0.5, swirl: 1.2, twinkle: 1.2 },
    streams: { level: 0.3, count: 8 }, rings: { level: 1, dashes: 16, spin: 0.4 }, sparks: { count: 100, speed: 1.2 },
  }),
  { ...theme('fro-3', 'Uncharted', 'The body becomes the night sky it set out under.', ['#e9f4ff', '#2f6bff', '#ffffff', '#7fe0d8', '#ffb65a'], {
    act: { sign: 'galaxy', manner: 1, with: ['motes'] },
    breath: 0.14, flow: 0.7, body: 0.7,
    shell: { level: 1, reach: 1.0, flame: 0.05 }, halo: { level: 1.1, size: 1.25 },
    rays: { level: 0.4, from: 0.5, count: 8, sharp: 9 }, ribbons: { level: 0.8, count: 6, turns: 1.1, width: 0.05, speed: 0.8, ripple: 0.4 },
    motes: { level: 1.4, count: 260, rise: 0.12, size: 0.7, swirl: 1.4, twinkle: 1.3 },
    streams: { level: 0, from: 1 }, rings: { level: 0.9, dashes: 60, spin: 0.2 }, sparks: { level: 0.5, count: 60, speed: 0.7 },
  }), cosmos: 0.85 },

  // ── The Phoenix: what is left after a fire, and what comes of it. Ash, ember, flame, and a morning. ──
  theme('pho-0', 'Ash', 'Grey, and falling. The fire is out; the warmth is not.', ['#d9d2cf', '#8a8582', '#ffb38a', '#5a5654'], {
    act: { sign: 'steam', manner: 0, with: ['streams'] },
    breath: 0.12, flow: 0.5, body: 0.3,
    shell: { level: 0.6, reach: 0.8, flame: 0.2 }, halo: { level: 0.5, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 150, rise: 0.2, size: 0.9, swirl: 0.5, twinkle: 0.3, fall: 0.8 },
    streams: { level: 0.6, count: 12, height: 0.9 }, rings: { level: 0.5, dashes: 0, spin: 0.03 }, sparks: { level: 0.3, count: 30, speed: 0.4 },
  }),
  theme('pho-1', 'Cinder', 'Red under the grey, in a slow heavy beat.', ['#ff8a4a', '#d9361e', '#ffc27a', '#7a1c12'], {
    act: { sign: 'pulse', manner: 1, with: ['sparks', 'streams'] },
    breath: 0.26, flow: 0.9, body: 0.6,
    shell: { level: 1, reach: 1.0, flame: 0.6 }, halo: { level: 0.8, size: 0.95 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 150, rise: 0.5, size: 0.7, swirl: 0.5, twinkle: 1 },
    streams: { level: 0.8, count: 16, height: 1.0 }, rings: { level: 1, dashes: 0, spin: 0.1 }, sparks: { level: 1, from: 0.2, count: 110, speed: 1.0, crackle: 0.2 },
  }),
  theme('pho-2', 'Blaze', 'It has caught. Tall flame, orange to white.', ['#ffb04a', '#ff5a1e', '#fff0b0', '#ff2a4a'], {
    act: { sign: 'blaze', manner: 0, with: ['streams', 'sparks', 'rings'] },
    breath: 0.3, flow: 1.4, body: 0.85,
    shell: { level: 1.3, reach: 1.9, flame: 1 }, halo: { level: 1.1, size: 1.1 },
    rays: { level: 0.3, from: 0.6, count: 9, sharp: 3 }, ribbons: { level: 0.5, count: 5, turns: 0.6, width: 0.07, speed: 1.6, ripple: 1.2 },
    motes: { level: 1.1, count: 190, rise: 0.7, size: 0.8, swirl: 0.6, twinkle: 1 },
    streams: { level: 1.1, count: 22, height: 1.3 }, rings: { level: 1.1, dashes: 0, spin: 0.2 }, sparks: { count: 130, speed: 1.3, crackle: 0.3 },
  }),
  theme('pho-3', 'Reborn', 'White gold and rose, rising: fire that has become light.', ['#fff6d6', '#ffc34a', '#ff7ab0', '#ffffff', '#ff8a2a'], {
    act: { sign: 'pillar', manner: 1, with: ['rays', 'streams', 'motes', 'sparks'] },
    breath: 0.2, flow: 1.1, body: 1,
    shell: { level: 1.3, reach: 1.8, flame: 0.7 }, halo: { level: 1.4, size: 1.35 },
    rays: { level: 1.1, from: 0.2, count: 12, sharp: 2.4 }, ribbons: { level: 0.8, count: 6, turns: 0.7, width: 0.1, speed: 1.0, ripple: 0.6 },
    motes: { level: 1.4, count: 260, rise: 0.6, size: 0.9, swirl: 0.6, twinkle: 1.1 },
    streams: { level: 1, count: 20, height: 1.4 }, rings: { level: 1.1, dashes: 0, spin: 0.15 }, sparks: { count: 120, speed: 1.1 },
  }),

  // ── The Flow (added 2026-12-12): water and air that move, and never in a straight line. Sea-glass, white, a deep blue. ──
  theme('flo-0', 'Trickle', 'A thin thread of light, finding its way.', ['#bff3ea', '#6fd6d0', '#ffffff', '#5a9cff'], {
    act: { sign: 'pulse', manner: 0, with: ['motes'] },
    breath: 0.2, flow: 1.0, body: 0.4,
    shell: { level: 0.7, reach: 0.8, flame: 0.15 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.6, from: 0.1, count: 3, turns: 1.1, width: 0.05, speed: 0.8, spread: 0.9, ripple: 0.9 },
    motes: { level: 0.7, count: 100, rise: 0.12, size: 0.7, swirl: 1.4, twinkle: 0.5 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.2 }, sparks: { level: 0, from: 1 },
  }),
  theme('flo-1', 'Current', 'It has a direction now, and it takes you with it.', ['#8fe8e0', '#3fc6d8', '#ffffff', '#4a8cff'], {
    act: { sign: 'aurora', manner: 0, with: ['streams', 'motes'] },
    breath: 0.22, flow: 1.4, body: 0.6,
    shell: { level: 0.9, reach: 1.1, flame: 0.3 }, halo: { level: 0.8, size: 1.0 },
    rays: { level: 0, from: 1 }, ribbons: { level: 1, from: 0.1, count: 6, turns: 1.3, width: 0.09, speed: 1.2, spread: 1.0, ripple: 1.1 },
    motes: { level: 1, count: 150, rise: 0.2, size: 0.8, swirl: 1.8, twinkle: 0.6 },
    streams: { level: 0.6, count: 12, height: 1.0 }, rings: { level: 0.7, dashes: 0, spin: 0.35 }, sparks: { level: 0, from: 1 },
  }),
  theme('flo-2', 'Tide', 'Wide and unhurried: in and out, like breath.', ['#7fe0f0', '#2fa8e0', '#eafcff', '#6a7cff', '#bff3ea'], {
    act: { sign: 'wheel', manner: 0, with: ['rings', 'motes'] },
    breath: 0.3, flow: 1.5, body: 0.6,
    shell: { level: 0.9, reach: 1.1, flame: 0.3 }, halo: { level: 0.9, size: 1.15 },
    rays: { level: 0, from: 1 }, ribbons: { level: 1.1, from: 0.1, count: 8, turns: 1.6, width: 0.09, speed: 1.3, spread: 1.2, ripple: 1.3 },
    motes: { level: 1.1, count: 200, rise: 0.22, size: 0.9, swirl: 2.2, twinkle: 0.7 },
    streams: { level: 0.7, count: 14, height: 1.1 }, rings: { level: 1.1, dashes: 0, spin: 0.45 }, sparks: { level: 0.3, count: 40, speed: 0.6 },
  }),
  theme('flo-3', 'Open water', 'Nothing in its way. Everything moves together.', ['#a8f0f5', '#3fc8ec', '#eafcff', '#7a8cff', '#ffd9c2'], {
    act: { sign: 'galaxy', manner: 1, with: ['streams', 'rings', 'motes'] },
    breath: 0.28, flow: 1.7, body: 0.7,
    shell: { level: 1, reach: 1.25, flame: 0.35 }, halo: { level: 1.1, size: 1.3 },
    rays: { level: 0.3, from: 0.5, count: 8, sharp: 2 }, ribbons: { level: 1.3, from: 0.1, count: 11, turns: 2.0, width: 0.11, speed: 1.5, spread: 1.3, ripple: 1.5 },
    motes: { level: 1.3, count: 260, rise: 0.26, size: 0.9, swirl: 2.6, twinkle: 0.9 },
    streams: { level: 0.9, count: 18, height: 1.3 }, rings: { level: 1.2, dashes: 0, spin: 0.5 }, sparks: { level: 0.4, count: 60, speed: 0.7 },
  }),

  // ── The Stillness (added 2026-12-12): light that hardly moves. Indigo, moon white, one warm lantern. ──
  theme('sti-0', 'Breath', 'Hardly there. One slow breath of light.', ['#cfd6ff', '#8f9ce8', '#ffffff', '#ffe2b0'], {
    act: { sign: 'sphere', manner: 0, with: ['motes'] },
    breath: 0.08, flow: 0.25, body: 0.35,
    shell: { level: 0.6, reach: 0.6, flame: 0 }, halo: { level: 0.7, size: 1.0 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.03, size: 0.9, swirl: 0.15, twinkle: 0.4 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.02 }, sparks: { level: 0, from: 1 },
  }),
  theme('sti-1', 'Lantern', 'A small warm light that does not flicker.', ['#ffe2b0', '#ffb86a', '#fff6e2', '#8f9ce8'], {
    act: { sign: 'hearth', manner: 0, with: ['motes'] },
    breath: 0.09, flow: 0.3, body: 0.5,
    shell: { level: 0.8, reach: 0.75, flame: 0.05 }, halo: { level: 1, size: 1.1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 110, rise: 0.04, size: 1.0, swirl: 0.2, twinkle: 0.5 },
    streams: { level: 0, from: 1 }, rings: { level: 0.8, dashes: 0, spin: 0.03 }, sparks: { level: 0, from: 1 },
  }),
  theme('sti-2', 'Moonlit', 'Cool silver, lying still on everything.', ['#e6ecff', '#a8b8ff', '#ffffff', '#6a70d8', '#ffe2b0'], {
    act: { sign: 'solstice', manner: 0, with: ['rings', 'motes'] },
    breath: 0.09, flow: 0.3, body: 0.75,
    shell: { level: 1, reach: 0.9, flame: 0 }, halo: { level: 1.3, size: 1.25 },
    rays: { level: 0.35, from: 0.5, count: 6, sharp: 9 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 150, rise: 0.04, size: 0.8, swirl: 0.2, twinkle: 0.8 },
    streams: { level: 0, from: 1 }, rings: { level: 1.1, dashes: 0, spin: 0.03 }, sparks: { level: 0, from: 1 },
  }),
  theme('sti-3', 'Still water', 'So quiet it holds the whole sky.', ['#ffffff', '#c2ccff', '#8f9cf0', '#ffe9c2', '#e6ecff'], {
    act: { sign: 'eclipse', manner: 0, with: ['rings', 'motes', 'rays'] },
    breath: 0.07, flow: 0.25, body: 1,
    shell: { level: 1.1, reach: 1.0, flame: 0 }, halo: { level: 1.5, size: 1.45 },
    rays: { level: 0.6, from: 0.3, count: 8, sharp: 10 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 220, rise: 0.03, size: 0.7, swirl: 0.15, twinkle: 1.1 },
    streams: { level: 0, from: 1 }, rings: { level: 1.4, dashes: 0, spin: 0.02 }, sparks: { level: 0, from: 1 },
  }),
  // ── The Circle (added 2026-12-12): lamp light and fire light, shared. Amber, coral, the violet of dusk. ──
  theme('cir-0', 'One lamp', 'A small warm light, waiting for company.', ['#ffd9a0', '#ffb45a', '#fff2dc', '#8f7ad8'], {
    act: { sign: 'hearth', manner: 0, with: ['motes'] },
    breath: 0.14, flow: 0.5, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.17 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.1, size: 0.8, swirl: 0.35, twinkle: 0.42 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.05 }, sparks: { level: 0, from: 1 },
  }),
  theme('cir-1', 'Lamplight', 'Wider now: there is room in it for someone else.', ['#ffc878', '#ff9a4a', '#fff0d6', '#a88ae0'], {
    act: { sign: 'pulse', manner: 0, with: ['rings', 'motes'] },
    breath: 0.18, flow: 0.8, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.24 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.13, size: 0.8, swirl: 0.45, twinkle: 0.51 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 0, spin: 0.07 }, sparks: { level: 0, from: 1 },
  }),
  theme('cir-2', 'Firelight', 'Warm on every face round it.', ['#ffb45a', '#ff6a3a', '#ffe9c2', '#c98ae0'], {
    act: { sign: 'blaze', manner: 0, with: ['sparks', 'streams'] },
    breath: 0.22, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.32 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 180, rise: 0.15, size: 0.8, swirl: 0.55, twinkle: 0.6 },
    streams: { level: 0.5, count: 10, height: 0.9 }, rings: { level: 1, dashes: 0, spin: 0.1 }, sparks: { level: 0.3, count: 30, speed: 0.5 },
  }),
  theme('cir-3', 'The whole square', 'Every light on, and yours among them.', ['#ffd08a', '#ff8a4a', '#fff6e2', '#ffb0c8', '#b89aff'], {
    act: { sign: 'sun', manner: 0, with: ['rings', 'motes', 'sparks'] },
    breath: 0.24, flow: 1.2, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.35 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 240, rise: 0.18, size: 0.8, swirl: 0.65, twinkle: 0.69 },
    streams: { level: 0.65, count: 14, height: 1.05 }, rings: { level: 1.2, dashes: 0, spin: 0.12 }, sparks: { level: 0.45, count: 55, speed: 0.7 },
  }),
  // ── The Arena (added 2026-12-12): held in, and then let go at once. Red, white, the grey of a hall. ──
  theme('are-0', 'Standby', 'A low red light: ready, and holding.', ['#ff8a7a', '#e8402c', '#ffe6e0', '#8a90a8'], {
    act: { sign: 'pulse', manner: 1, with: ['rings'] },
    breath: 0.14, flow: 0.5, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.28 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.14, size: 0.8, swirl: 0.28, twinkle: 0.35 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 12, spin: 0.18 }, sparks: { level: 0, from: 1 },
  }),
  theme('are-1', 'First whistle', 'Sharp, and quick to answer.', ['#ff6a5a', '#f02c1c', '#ffffff', '#b8bcd0'], {
    act: { sign: 'strike', manner: 0, with: ['sparks', 'rays'] },
    breath: 0.18, flow: 0.8, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.39 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0.3, from: 0.5, count: 6, sharp: 6 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.18, size: 0.8, swirl: 0.36, twinkle: 0.42 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 12, spin: 0.27 }, sparks: { level: 0.3, count: 30, speed: 0.5 },
  }),
  theme('are-2', 'The roar', 'The whole hall behind it.', ['#ff5a4a', '#d81c12', '#fff0ea', '#ffb0a0', '#c9cde0'], {
    act: { sign: 'pillar', manner: 0, with: ['streams', 'sparks', 'rays'] },
    breath: 0.22, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.5 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0.45, from: 0.5, count: 8, sharp: 6 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 180, rise: 0.22, size: 0.8, swirl: 0.44, twinkle: 0.5 },
    streams: { level: 0.5, count: 10, height: 0.9 }, rings: { level: 1, dashes: 12, spin: 0.36 }, sparks: { level: 0.45, count: 55, speed: 0.7 },
  }),
  theme('are-3', 'Match point', 'Everything it has, and nothing held back.', ['#ff7a6a', '#f0281a', '#ffffff', '#ffd0c8', '#e0e4f2'], {
    act: { sign: 'blaze', manner: 1, with: ['streams', 'sparks', 'rays', 'rings'] },
    breath: 0.24, flow: 1.2, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.55 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0.6, from: 0.5, count: 10, sharp: 6 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 240, rise: 0.26, size: 0.8, swirl: 0.52, twinkle: 0.57 },
    streams: { level: 0.65, count: 14, height: 1.05 }, rings: { level: 1.2, dashes: 12, spin: 0.45 }, sparks: { level: 0.6, count: 80, speed: 0.9 },
  }),
  // ── The Playground (added 2026-12-12): quick and bright, never still. Yellow, blue, coral. ──
  theme('pla-0', 'Recess', 'A bright edge, ready to run off.', ['#ffe07a', '#ffd23f', '#8fc4ff', '#ffffff'], {
    act: { sign: 'ripple', manner: 0, with: ['motes'] },
    breath: 0.14, flow: 0.5, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.1 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.15, size: 0.8, swirl: 1.12, twinkle: 0.84 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 7, spin: 0.3 }, sparks: { level: 0, from: 1 },
  }),
  theme('pla-1', 'Hopscotch', 'It skips, and comes back round.', ['#ffd23f', '#2f7ad8', '#ff8a70', '#ffffff'], {
    act: { sign: 'wheel', manner: 0, with: ['rings', 'sparks'] },
    breath: 0.18, flow: 0.8, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.14 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.2, size: 0.8, swirl: 1.44, twinkle: 1.02 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 7, spin: 0.45 }, sparks: { level: 0.3, count: 30, speed: 0.5 },
  }),
  theme('pla-2', 'Cartwheel', 'Colour turning over itself.', ['#ffd23f', '#4a96f0', '#ff6f5e', '#3fc8b8', '#ffffff'], {
    act: { sign: 'nimbus', manner: 0, with: ['rings', 'sparks', 'motes'] },
    breath: 0.22, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.18 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.6, from: 0.1, count: 3, turns: 1.1, width: 0.05, speed: 1.1, spread: 1, ripple: 1 },
    motes: { level: 1, count: 180, rise: 0.24, size: 0.8, swirl: 1.76, twinkle: 1.2 },
    streams: { level: 0, from: 1 }, rings: { level: 1, dashes: 7, spin: 0.6 }, sparks: { level: 0.45, count: 55, speed: 0.7 },
  }),
  theme('pla-3', 'Midday', 'The whole yard in full sun.', ['#ffe066', '#3f8cf0', '#ff7a66', '#2fc8b4', '#fff6d8'], {
    act: { sign: 'sun', manner: 1, with: ['rings', 'sparks', 'motes', 'rays'] },
    breath: 0.24, flow: 1.2, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.2 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0.3, from: 0.5, count: 6, sharp: 3 }, ribbons: { level: 0.8, from: 0.1, count: 5, turns: 1.3, width: 0.07, speed: 1.3, spread: 1, ripple: 1 },
    motes: { level: 1.2, count: 240, rise: 0.29, size: 0.8, swirl: 2.08, twinkle: 1.38 },
    streams: { level: 0, from: 1 }, rings: { level: 1.2, dashes: 7, spin: 0.75 }, sparks: { level: 0.6, count: 80, speed: 0.9 },
  }),
  // ── The Stage (added 2026-12-12): made to be looked at. Magenta, violet, the gold of a lamp. ──
  theme('sta-0', 'Rehearsal', 'A line of light round you, still being worked out.', ['#ffb0e6', '#ff6ad0', '#c9a6ff', '#ffffff'], {
    act: { sign: 'aurora', manner: 1, with: ['motes'] },
    breath: 0.14, flow: 0.5, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.12 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.6, from: 0.1, count: 3, turns: 1.1, width: 0.05, speed: 0.7, spread: 1, ripple: 1 },
    motes: { level: 0.6, count: 80, rise: 0.1, size: 0.8, swirl: 0.84, twinkle: 0.91 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.21 }, sparks: { level: 0, from: 1 },
  }),
  theme('sta-1', 'First light', 'One lamp finds you.', ['#ff8adc', '#ff4ac4', '#a680ff', '#ffe2a8'], {
    act: { sign: 'wheel', manner: 0, with: ['rings', 'motes'] },
    breath: 0.18, flow: 0.8, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.17 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0.8, from: 0.1, count: 5, turns: 1.3, width: 0.07, speed: 0.9, spread: 1, ripple: 1 },
    motes: { level: 0.9, count: 130, rise: 0.13, size: 0.8, swirl: 1.08, twinkle: 1.1 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 0, spin: 0.31 }, sparks: { level: 0, from: 1 },
  }),
  theme('sta-2', 'Colour', 'Magenta and violet, crossing.', ['#ff6ad0', '#f03cb8', '#8f6aff', '#ffd27a', '#ffffff'], {
    act: { sign: 'pillar', manner: 0, with: ['rings', 'rays', 'motes'] },
    breath: 0.22, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.23 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0.3, from: 0.5, count: 6, sharp: 5 }, ribbons: { level: 1, from: 0.1, count: 7, turns: 1.5, width: 0.08, speed: 1.1, spread: 1, ripple: 1 },
    motes: { level: 1, count: 180, rise: 0.15, size: 0.8, swirl: 1.32, twinkle: 1.3 },
    streams: { level: 0, from: 1 }, rings: { level: 1, dashes: 0, spin: 0.42 }, sparks: { level: 0, from: 1 },
  }),
  theme('sta-3', 'Curtain call', 'Every lamp in the house, and all of them on you.', ['#ff7ad8', '#ff4ac4', '#9a78ff', '#ffd98a', '#fff0fa'], {
    act: { sign: 'galaxy', manner: 1, with: ['rings', 'rays', 'sparks', 'motes'] },
    breath: 0.24, flow: 1.2, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.25 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0.45, from: 0.5, count: 8, sharp: 5 }, ribbons: { level: 1.2, from: 0.1, count: 9, turns: 1.7, width: 0.1, speed: 1.3, spread: 1, ripple: 1 },
    motes: { level: 1.2, count: 240, rise: 0.18, size: 0.8, swirl: 1.56, twinkle: 1.49 },
    streams: { level: 0, from: 1 }, rings: { level: 1.2, dashes: 0, spin: 0.52 }, sparks: { level: 0.3, count: 30, speed: 0.5 },
  }),
  // ── The Atelier (added 2026-12-12): calm, and exact. The white of marble, warm grey, a little gold. ──
  theme('ate-0', 'Plaster dust', 'Fine and pale, settling.', ['#f2ece2', '#d8cfc2', '#b8aea2', '#ffffff'], {
    act: { sign: 'nimbus', manner: 2, with: ['motes'] },
    breath: 0.1, flow: 0.35, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.04 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.03, size: 0.8, swirl: 0.28, twinkle: 0.35, fall: 0.25 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.04 }, sparks: { level: 0, from: 1 },
  }),
  theme('ate-1', 'First cut', 'A clean edge of light.', ['#f6efe4', '#e2d6c4', '#c8b89e', '#ffffff'], {
    act: { sign: 'crystal', manner: 1, with: ['motes', 'rings'] },
    breath: 0.13, flow: 0.56, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.06 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.04, size: 0.8, swirl: 0.36, twinkle: 0.42, fall: 0.25 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 0, spin: 0.05 }, sparks: { level: 0, from: 1 },
  }),
  theme('ate-2', 'Fine line', 'Close to the body, and sure of it.', ['#fbf4e8', '#ead9bc', '#d8bc8a', '#ffffff', '#c9c2b8'], {
    act: { sign: 'sphere', manner: 1, with: ['motes', 'rings'] },
    breath: 0.15, flow: 0.7, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.07 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 180, rise: 0.06, size: 0.8, swirl: 0.44, twinkle: 0.5, fall: 0.25 },
    streams: { level: 0, from: 1 }, rings: { level: 1, dashes: 0, spin: 0.07 }, sparks: { level: 0, from: 1 },
  }),
  theme('ate-3', 'North light', 'Even, clear, and nothing hidden.', ['#fff8ec', '#f0dcb4', '#e2c07a', '#ffffff', '#d8d2c8'], {
    act: { sign: 'solstice', manner: 1, with: ['motes', 'rings', 'rays'] },
    breath: 0.17, flow: 0.84, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.08 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0.3, from: 0.5, count: 6, sharp: 8 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 240, rise: 0.07, size: 0.8, swirl: 0.52, twinkle: 0.57, fall: 0.25 },
    streams: { level: 0, from: 1 }, rings: { level: 1.2, dashes: 0, spin: 0.09 }, sparks: { level: 0, from: 1 },
  }),
  // ── The Daybreak (added 2026-12-12): light, and getting lighter. Peach, pale gold, the blue of a clear morning. ──
  theme('day-0', 'Cold air', 'Thin and blue, before the sun.', ['#bcd2ff', '#8fb0f0', '#ffc8b4', '#ffffff'], {
    act: { sign: 'ripple', manner: 2, with: ['motes'] },
    breath: 0.12, flow: 0.42, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.1 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.21, size: 0.8, swirl: 0.35, twinkle: 0.63 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 0, spin: 0.07 }, sparks: { level: 0, from: 1 },
  }),
  theme('day-1', 'Dew', 'The first colour, caught in small drops.', ['#ffc4ae', '#ffb3a0', '#a8c8ff', '#fff0dc'], {
    act: { sign: 'nimbus', manner: 1, with: ['motes', 'rays'] },
    breath: 0.15, flow: 0.68, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.14 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0.3, from: 0.5, count: 6, sharp: 2 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.27, size: 0.8, swirl: 0.45, twinkle: 0.77 },
    streams: { level: 0, from: 1 }, rings: { level: 0.7, dashes: 0, spin: 0.11 }, sparks: { level: 0, from: 1 },
  }),
  theme('day-2', 'Birdsong', 'Warm, and rising with the sun.', ['#ffd0a0', '#ffb08a', '#ffe6a8', '#bfe0ff', '#ffffff'], {
    act: { sign: 'solstice', manner: 1, with: ['motes', 'rays', 'streams'] },
    breath: 0.19, flow: 0.85, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.18 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0.45, from: 0.5, count: 8, sharp: 2 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 180, rise: 0.33, size: 0.8, swirl: 0.55, twinkle: 0.9 },
    streams: { level: 0.5, count: 10, height: 0.9 }, rings: { level: 1, dashes: 0, spin: 0.14 }, sparks: { level: 0, from: 1 },
  }),
  theme('day-3', 'Clear day', 'A whole morning in it, and the day still ahead.', ['#ffe0a8', '#ffc078', '#fff2c8', '#a8d8ff', '#ffffff'], {
    act: { sign: 'sun', manner: 1, with: ['motes', 'rays', 'streams', 'rings'] },
    breath: 0.2, flow: 1.02, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.2 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0.6, from: 0.5, count: 10, sharp: 2 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 240, rise: 0.39, size: 0.8, swirl: 0.65, twinkle: 1.03 },
    streams: { level: 0.65, count: 14, height: 1.05 }, rings: { level: 1.2, dashes: 0, spin: 0.18 }, sparks: { level: 0, from: 1 },
  }),
  // ── The Rooftops (added 2026-12-12): air, height, and going where you like. Orange on navy, a little teal. ──
  theme('roo-0', 'Night air', 'Cool and thin, close to the body.', ['#8fa8ff', '#5f8cff', '#ffb07a', '#ffffff'], {
    act: { sign: 'steam', manner: 1, with: ['motes'] },
    breath: 0.14, flow: 0.5, body: 0.35,
    shell: { level: 0.6, reach: 0.7, flame: 0.23 }, halo: { level: 0.6, size: 0.9 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.6, count: 80, rise: 0.24, size: 0.8, swirl: 0.49, twinkle: 0.49 },
    streams: { level: 0, from: 1 }, rings: { level: 0.5, dashes: 5, spin: 0.12 }, sparks: { level: 0, from: 1 },
  }),
  theme('roo-1', 'Updraft', 'It lifts off you and goes up.', ['#ff9a5a', '#5f8cff', '#3fc0b8', '#ffe2c4'], {
    act: { sign: 'pulse', manner: 0, with: ['streams', 'motes'] },
    breath: 0.18, flow: 0.8, body: 0.5,
    shell: { level: 0.8, reach: 0.9, flame: 0.32 }, halo: { level: 0.8, size: 1 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 0.9, count: 130, rise: 0.31, size: 0.8, swirl: 0.63, twinkle: 0.59 },
    streams: { level: 0.5, count: 10, height: 0.9 }, rings: { level: 0.7, dashes: 5, spin: 0.18 }, sparks: { level: 0, from: 1 },
  }),
  theme('roo-2', 'Open sky', 'Orange across navy, and room all round.', ['#ffa060', '#ff7a3a', '#5f8cff', '#3fc8c0', '#ffffff'], {
    act: { sign: 'aurora', manner: 0, with: ['streams', 'motes', 'rings'] },
    breath: 0.22, flow: 1, body: 0.6,
    shell: { level: 0.9, reach: 1.05, flame: 0.41 }, halo: { level: 1, size: 1.15 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1, count: 180, rise: 0.37, size: 0.8, swirl: 0.77, twinkle: 0.7 },
    streams: { level: 0.65, count: 14, height: 1.05 }, rings: { level: 1, dashes: 5, spin: 0.24 }, sparks: { level: 0, from: 1 },
  }),
  theme('roo-3', 'First sun', 'The whole edge of the city alight.', ['#ffb070', '#ff8a3a', '#7a9cff', '#4fd0c8', '#fff0dc'], {
    act: { sign: 'blaze', manner: 0, with: ['streams', 'motes', 'rings', 'sparks'] },
    breath: 0.24, flow: 1.2, body: 0.68,
    shell: { level: 1, reach: 1.2, flame: 0.45 }, halo: { level: 1.15, size: 1.3 },
    rays: { level: 0, from: 1 }, ribbons: { level: 0, from: 1 },
    motes: { level: 1.2, count: 240, rise: 0.44, size: 0.8, swirl: 0.91, twinkle: 0.8 },
    streams: { level: 0.8, count: 18, height: 1.2 }, rings: { level: 1.2, dashes: 5, spin: 0.3 }, sparks: { level: 0.3, count: 30, speed: 0.5 },
  }),
]

export const themeById = Object.fromEntries([...THEMES, ...SKETCH_AURAS].map((t) => [t.id, t])) as Record<string, AuraTheme>

/** What an administrator can change about a theme without touching it. */
export interface ThemeTuning { intensity?: number; pulse?: number; density?: number; off?: string[] }
