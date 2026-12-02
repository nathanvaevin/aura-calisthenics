/**
 * What a character has on: plain data, like the Aura themes, safe to import anywhere.
 *
 * Each thing worn is a file of its own (`public/characters/wear/`, built by `npm run winter:build`), so only what
 * someone has on is loaded. A piece says which file, in which two colours, how its cloth is drawn, and which parts
 * of the body it covers: the skin under those is left out, so it cannot show through in any movement.
 */

/** How cloth is drawn: plain, knitted in rows, striped in its two colours, or knitted with a patterned band across the chest. */
export const PATTERNS = ['plain', 'knit', 'stripes', 'band'] as const
export type Pattern = (typeof PATTERNS)[number]

/** Parts of the body something worn can cover. */
export type Covers = 'hands' | 'shins' | 'feet' | 'ankles' | 'torso' | 'shoulders'

export interface WornPiece {
  /** The file it is in: `characters/wear/<file>-<male|female>.glb`. */
  file: string
  main: string
  trim: string
  pattern: Pattern
  covers?: Covers[]
}

/** The same things on, in the same colours. */
export const sameWear = (a: WornPiece[] | undefined, b: WornPiece[] | undefined) =>
  (a?.length ?? 0) === (b?.length ?? 0) && (a ?? []).every((p, i) => p.file === b![i].file && p.main === b![i].main && p.trim === b![i].trim && p.pattern === b![i].pattern)
