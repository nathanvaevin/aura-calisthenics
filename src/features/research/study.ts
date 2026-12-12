/**
 * The Why Behind Movement (the owner's fourth brief of the Master Pack, 2026-12-12): a research experience, opened by
 * a link, that asks people why they train and lets them look at, choose, rank and combine the universes being
 * sketched (VISUALS.md §17, §18). Plain data and rules: the questions, in order, and what an answer looks like.
 *
 * What is asked comes before what is shown: the open questions about why someone trains are answered before any
 * universe is seen, and a universe is shown by its name, its line and its look, never by the reason it was made
 * around (`why`). Nobody is sorted into a kind of person. Research answers are kept apart from training: nothing
 * here reads or writes an athlete's record, and nothing under `src/domain/scoring` reads this.
 */
import { SKETCHES, type LabUniverse } from '@/features/lab/universes'

/** The study, and the wording someone agreed to. Change the wording and the version changes with it. */
export const STUDY = 'why-1'
export const CONSENT_VERSION = 'why-1 · 2026-12-12'
export const CONSENT = 'By starting you say that you are 18 or older, and that Aurathletics may use your answers to improve the app. They are kept apart from any training record, with no name unless you give one at the end.'
export const MINUTES = '5 to 7 minutes'

export interface Option { id: string; label: string }
/** One answer: words, one choice, several, or a mix. Every question's answer has this shape, under the question's id. */
export interface Answer { text?: string; choice?: string; choices?: string[] }

interface Base { id: string; ask: string; hint?: string }
export type Step =
  | (Base & { kind: 'text'; placeholder?: string })
  | (Base & { kind: 'one'; options: Option[] })
  | (Base & { kind: 'many'; options: Option[]; max?: number; other?: string })
  /** Who shows the worlds: one of the two characters. */
  | (Base & { kind: 'guide' })
  /** The worlds, side by side: any that pull, up to `max`. */
  | (Base & { kind: 'pick'; max: number })
  /** Inside each one chosen: it grows through its four stages, and a reaction is asked for. */
  | (Base & { kind: 'explore' })
  | (Base & { kind: 'rank' })
  /** A world of one's own: the place from one, the Aura from another. */
  | (Base & { kind: 'blend' })
  | (Base & { kind: 'reject'; none: string })
  | (Base & { kind: 'contact' })

const opts = (...rows: [id: string, label: string][]): Option[] => rows.map(([id, label]) => ({ id, label }))

/** How a world felt, once inside it. */
export const FEELINGS = opts(['love', 'Love it'], ['like', 'Like it'], ['no', 'Not for me'])

export const STEPS: Step[] = [
  // ── Why: asked before anything is shown ──
  { id: 'start', kind: 'text', ask: 'What made you start training?', hint: 'Any kind of training. A few words are enough.', placeholder: 'I started because…' },
  { id: 'stay', kind: 'text', ask: 'What keeps you coming back to it?', hint: 'Or what would, if you have stopped.', placeholder: 'I keep going because…' },
  { id: 'good', kind: 'text', ask: 'Think of your best session lately. What made it good?', placeholder: 'It was good because…' },
  {
    id: 'hard', kind: 'many', ask: 'What gets in the way?', hint: 'Tap all that are true for you.', other: 'Something else…',
    options: opts(['time', 'Time'], ['energy', 'Energy'], ['pain', 'Injury or pain'], ['plan', 'Not knowing what to do'], ['alone', 'Training alone'], ['drive', 'Losing the will to go'], ['progress', 'Not seeing progress'], ['place', 'Place or equipment'], ['cost', 'Cost'], ['nothing', 'Nothing much']),
  },
  { id: 'goal', kind: 'text', ask: 'What do you most want to be able to do a year from now?', placeholder: 'A year from now I want to…' },
  // ── Habits ──
  { id: 'often', kind: 'one', ask: 'How often do you train in a normal week?', options: opts(['0', 'Less than once'], ['1-2', 'Once or twice'], ['3-4', 'Three or four times'], ['5+', 'Five times or more']) },
  { id: 'since', kind: 'one', ask: 'How long have you been training?', options: opts(['<6m', 'Less than six months'], ['6-24m', 'Six months to two years'], ['2-5y', 'Two to five years'], ['5y+', 'More than five years']) },
  {
    id: 'how', kind: 'many', ask: 'How do you train?', hint: 'Tap all that fit.',
    options: opts(['alone', 'On my own'], ['friend', 'With a friend'], ['group', 'In a group or class'], ['coach', 'With a coach'], ['app', 'With an app or a plan'], ['outside', 'Outside'], ['home', 'At home'], ['gym', 'In a gym']),
  },
  // ── The worlds ──
  { id: 'guide', kind: 'guide', ask: 'Now imagine your training had a world of its own.', hint: 'It grows as you do. Who shows you round?' },
  { id: 'pick', kind: 'pick', ask: 'Which worlds pull you in?', hint: 'Tap up to five. You step inside them next.', max: 5 },
  { id: 'explore', kind: 'explore', ask: 'How does it feel in here?', hint: 'Watch it grow, turn it, press Activate.' },
  { id: 'rank', kind: 'rank', ask: 'Put them in order.', hint: 'Tap your favourite first.' },
  { id: 'blend', kind: 'blend', ask: 'Now make one of your own.', hint: 'Take the place from one world and the light from another.' },
  {
    id: 'matters', kind: 'many', ask: 'What would matter most to you in a world like this?', hint: 'Choose up to three.', max: 3,
    options: opts(['place', 'The place'], ['grows', 'Seeing it grow as I progress'], ['aura', 'The light round the character'], ['character', 'The character'], ['skills', 'My skills laid out as a world'], ['wear', 'Things to earn and wear'], ['words', 'The way it speaks to me'], ['others', 'Other people in it'], ['none', 'None of this matters to me']),
  },
  { id: 'reject', kind: 'reject', ask: 'Is there one you would not want?', hint: 'Tap any. A word on why helps us.', none: 'No, they are all fine' },
  { id: 'missing', kind: 'text', ask: 'What is missing? Describe a world you would want.', hint: 'Anything: a place, a feeling, a film, a memory.', placeholder: 'My world would be…' },
  { id: 'wish', kind: 'text', ask: 'One thing you would like Aurathletics to do for you?', placeholder: 'I would like it to…' },
  // ── About you: each may be skipped ──
  { id: 'athlete', kind: 'one', ask: 'Do you train with Aurathletics now?', options: opts(['yes', 'Yes'], ['before', 'I did before'], ['no', 'No']) },
  { id: 'age', kind: 'one', ask: 'How old are you?', hint: 'Skip it if you prefer.', options: opts(['18-24', '18 to 24'], ['25-34', '25 to 34'], ['35-44', '35 to 44'], ['45-54', '45 to 54'], ['55+', '55 or older']) },
  { id: 'gender', kind: 'one', ask: 'How do you describe yourself?', hint: 'Skip it if you prefer.', options: opts(['woman', 'Woman'], ['man', 'Man'], ['other', 'In another way']) },
  { id: 'contact', kind: 'contact', ask: 'Want to try new things before anyone else?', hint: 'Leave a name and an address and we ask you first. Otherwise your answers stay without a name.' },
]

export const stepById = Object.fromEntries(STEPS.map((s) => [s.id, s])) as Record<string, Step>

/** The universes shown: every one being sketched. Shown by name, line and look. */
export const WORLDS: LabUniverse[] = SKETCHES
export const worldById = Object.fromEntries(WORLDS.map((w) => [w.id, w])) as Record<string, LabUniverse>
/**
 * A still of a world at its last stage, with one of the two characters in it: for the gallery, and for a device that
 * cannot draw the world itself. Taken from the worlds as they are drawn (`npm run research:stills`, with the app
 * running), so a still is never something the world is not.
 */
export const stillOf = (id: string, character: 'male' | 'female') => `${import.meta.env.BASE_URL}research/${id}-${character}.jpg`

/**
 * The worlds in the order one participant is shown them: different for each, the same every time for the same one.
 * Whatever stands first is chosen more often, so nothing stands first for everyone.
 */
export function shuffled(seed: string): LabUniverse[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
  const out = [...WORLDS]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** The steps someone actually meets: with nothing chosen there is nothing to go into, rank or combine. */
export function pathOf(picked: string[]): Step[] {
  return STEPS.filter((s) => {
    if (s.kind === 'explore' || s.kind === 'blend') return picked.length > 0
    if (s.kind === 'rank') return picked.length > 1
    return true
  })
}

/** Whether a step has been answered: what the button says depends on it, and nothing but the choice of worlds is required. */
export function answered(step: Step, a: Answer | undefined, state: { picked: string[]; ranking: string[] }): boolean {
  if (step.kind === 'pick') return state.picked.length > 0
  if (step.kind === 'rank') return state.ranking.length > 0
  if (step.kind === 'explore' || step.kind === 'blend' || step.kind === 'contact' || step.kind === 'reject') return true
  return !!(a?.text?.trim() || a?.choice || a?.choices?.length)
}

/** A ranking is every chosen world, once: those tapped in order, then the rest as they were chosen. */
export const rankingOf = (tapped: string[], picked: string[]) => [...tapped.filter((id) => picked.includes(id)), ...picked.filter((id) => !tapped.includes(id))]
