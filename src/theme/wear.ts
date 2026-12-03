/**
 * What there is to wear (Winter Wonderland, VISUALS.md §15): pure data and rules.
 *
 * A character has a few places something can be worn (`WEAR_SLOTS`), one thing in each, chosen freely and each in one
 * of five colourways. All of it is everyone's from the start (the owner left this to us, 2026-12-02: the winter Auras
 * are what is earned). It is presentation only: nothing under `src/domain/scoring` reads any of it.
 *
 * Original designs, all of them: a hat, a scarf, a sweater in the manner of the season, and nobody's costume.
 */
import type { Covers, Pattern, WornPiece } from '@/visual/wear'
import type { UniverseId } from './themes'

export const WEAR_SLOTS = ['head', 'ears', 'neck', 'top', 'hands', 'legs', 'feet', 'small'] as const
export type WearSlot = (typeof WEAR_SLOTS)[number]

export const SLOT_NAMES: Record<WearSlot, string> = { head: 'Head', ears: 'Ears', neck: 'Neck', top: 'Top', hands: 'Hands', legs: 'Legs', feet: 'Feet', small: 'Small things' }

export interface WearItem {
  id: string
  slot: WearSlot
  name: string
  line: string
  /** The file its shape is in; two things can be one shape drawn differently (the two sweaters). */
  file: string
  pattern: Pattern
  covers?: Covers[]
  /** It has no colour of its own to choose (ice, antlers). */
  fixed?: boolean
}

export const WEAR: WearItem[] = [
  { id: 'santa', slot: 'head', name: 'Santa hat', line: 'Fur band, the point fallen to one side.', file: 'santa', pattern: 'plain' },
  { id: 'santa-long', slot: 'head', name: 'Long Santa hat', line: 'A long tail that hangs, and swings when you move.', file: 'santa-long', pattern: 'plain' },
  { id: 'beanie-pom', slot: 'head', name: 'Bobble hat', line: 'Knitted, a turned-up cuff, a ball of fur on top.', file: 'beanie-pom', pattern: 'knit' },
  { id: 'beanie', slot: 'head', name: 'Beanie', line: 'Ribbed, a little slack at the back.', file: 'beanie', pattern: 'knit' },
  { id: 'crown', slot: 'head', name: 'Snowflake crown', line: 'A circlet of ice with points of crystal.', file: 'crown', pattern: 'plain', fixed: true },
  { id: 'antlers', slot: 'head', name: 'Reindeer antlers', line: 'Antlers and soft ears on a band.', file: 'antlers', pattern: 'plain' },
  { id: 'earmuffs', slot: 'ears', name: 'Earmuffs', line: 'Fur over the ears. They go with any hat.', file: 'earmuffs', pattern: 'plain' },
  { id: 'scarf', slot: 'neck', name: 'Knotted scarf', line: 'Striped, tied short at the front.', file: 'scarf', pattern: 'stripes' },
  { id: 'scarf-long', slot: 'neck', name: 'Long scarf', line: 'Two long ends that hang, the right way up or upside down.', file: 'scarf-long', pattern: 'knit' },
  { id: 'shawl', slot: 'neck', name: 'Shawl', line: 'Thick knit over the shoulders.', file: 'shawl', pattern: 'knit', covers: ['shoulders'] },
  { id: 'sweater', slot: 'top', name: 'Festive sweater', line: 'A band of snowflakes across the chest and round each sleeve.', file: 'sweater', pattern: 'band', covers: ['torso'] },
  { id: 'knit', slot: 'top', name: 'Winter knit', line: 'The same sweater, plain.', file: 'sweater', pattern: 'knit', covers: ['torso'] },
  { id: 'gloves', slot: 'hands', name: 'Gloves', line: 'Close-fitting, every finger its own.', file: 'gloves', pattern: 'plain', covers: ['hands'] },
  { id: 'mittens', slot: 'hands', name: 'Mittens', line: 'Thick knit with a fur cuff.', file: 'mittens', pattern: 'knit', covers: ['hands'] },
  { id: 'leg-warmers', slot: 'legs', name: 'Leg warmers', line: 'Loose knit from the ankle to under the knee.', file: 'leg-warmers', pattern: 'knit', covers: ['shins'] },
  { id: 'socks', slot: 'legs', name: 'Festive socks', line: 'Striped, half way up the shin.', file: 'socks', pattern: 'stripes', covers: ['feet'] },
  { id: 'boots', slot: 'feet', name: 'Winter boots', line: 'A fur cuff and a proper sole.', file: 'boots', pattern: 'plain', covers: ['ankles'] },
  { id: 'bell', slot: 'small', name: 'Bell', line: 'A ribbon round the neck, a gold bell on it.', file: 'bell', pattern: 'plain' },
  { id: 'snowflake', slot: 'small', name: 'Snowflake pin', line: 'A snowflake of ice on the waistband.', file: 'snowflake', pattern: 'plain', fixed: true },
  { id: 'ornament', slot: 'small', name: 'Ornament', line: 'A glass ball on a knitted wristband.', file: 'ornament', pattern: 'knit' },
]
export const wearById = Object.fromEntries(WEAR.map((w) => [w.id, w])) as Record<string, WearItem>
export const wearIn = (slot: WearSlot) => WEAR.filter((w) => w.slot === slot)

/** A colourway: the colour of the thing, and of its fur, stripes or pattern. */
export interface WearColour { id: string; name: string; main: string; trim: string }
export const WEAR_COLOURS: WearColour[] = [
  { id: 'red', name: 'Red', main: '#b3161f', trim: '#f4f0e8' },
  { id: 'ice', name: 'Ice blue', main: '#7fc4ea', trim: '#ffffff' },
  { id: 'pine', name: 'Pine green', main: '#1c5a3b', trim: '#efe6d2' },
  { id: 'midnight', name: 'Midnight', main: '#1a2142', trim: '#c9d4f2' },
  { id: 'cream', name: 'Cream', main: '#ece2cd', trim: '#b3161f' },
]
export const wearColour = (id: string | undefined) => WEAR_COLOURS.find((c) => c.id === id) ?? WEAR_COLOURS[0]

/** What someone has chosen to wear: one thing for a slot, in a colourway. */
export type Worn = Partial<Record<WearSlot, { item: string; colour: string }>>

/**
 * What a character has on before anything was chosen (the owner's choice, 2026-12-03): a Santa hat. It can be changed
 * for something else or taken off like anything worn; taken off, the slot is kept as `BARE`, so the hat does not come back.
 */
export const STARTS_WITH: Worn = { head: { item: 'santa', colour: 'red' } }
export const BARE = 'nothing'

/** What is on, all told: what was chosen, over what a character starts with; a slot left bare on purpose has nothing. */
export function wornOf(chosen: Worn | undefined): Worn {
  const out: Worn = { ...STARTS_WITH, ...chosen }
  for (const slot of WEAR_SLOTS) if (out[slot]?.item === BARE) delete out[slot]
  return out
}
/** What to keep for a slot from which a thing is taken off: nothing at all, or `BARE` where the character starts with something there. */
export const takenOff = (slot: WearSlot): Worn[WearSlot] => (STARTS_WITH[slot] ? { item: BARE, colour: STARTS_WITH[slot]!.colour } : undefined)

/** The universes whose character can wear these. */
export const WEARS: UniverseId[] = ['winter']

/** Only what exists is kept: a choice that names something there no longer is, or in the wrong place, is dropped. */
export function cleanWorn(worn: unknown): Worn {
  const out: Worn = {}
  if (!worn || typeof worn !== 'object') return out
  for (const slot of WEAR_SLOTS) {
    const c = (worn as Record<string, { item?: unknown; colour?: unknown } | undefined>)[slot]
    const item = typeof c?.item === 'string' ? wearById[c.item] : undefined
    if (c?.item === BARE && STARTS_WITH[slot]) out[slot] = { item: BARE, colour: STARTS_WITH[slot]!.colour }
    else if (item?.slot === slot) out[slot] = { item: item.id, colour: wearColour(typeof c?.colour === 'string' ? c.colour : undefined).id }
  }
  return out
}

/** What the stage is given: each thing as a file, its colours and what it covers. In the order of the slots. `chosen` is what was chosen; what a character starts with is added. */
export function piecesOf(chosen: Worn | undefined): WornPiece[] {
  const out: WornPiece[] = [], worn = wornOf(chosen)
  for (const slot of WEAR_SLOTS) {
    const c = worn[slot], item = c && wearById[c.item]
    if (!item || item.slot !== slot) continue
    const colour = wearColour(c.colour)
    out.push({ file: item.file, main: colour.main, trim: colour.trim, pattern: item.pattern, covers: item.covers })
  }
  return out
}
