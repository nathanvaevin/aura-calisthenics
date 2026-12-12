import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { begin, rowOf, type Session } from './session'
import { CONSENT, CONSENT_VERSION, STEPS, STUDY, WORLDS, answered, pathOf, rankingOf, shuffled, stepById } from './study'
import { inWords } from './Responses'
import { KNOWN, LIMITS } from '@/features/lab/known'

const root = resolve(__dirname, '../../..')
const src = (rel: string) => readFileSync(resolve(root, rel), 'utf8')
const at = (id: string) => STEPS.findIndex((s) => s.id === id)

describe('The Why Behind Movement', () => {
  it('asks one thing per step, each with an id of its own', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.ask.length, s.id).toBeGreaterThan(8)
      if ('options' in s) expect(new Set(s.options.map((o) => o.id)).size, s.id).toBe(s.options.length)
    }
    // Feelings about a world are kept as `feel.<world>`: no question may take that name.
    // …nor `seen` (live worlds or stills) or `order` (the order the worlds stood in).
    expect(STEPS.some((s) => s.id.startsWith('feel') || s.id === 'seen' || s.id === 'order')).toBe(false)
  })

  it('asks why someone trains before it shows a world, and never shows the reason a world was made around', () => {
    for (const id of ['start', 'stay', 'good', 'goal']) expect(at(id), id).toBeLessThan(at('guide'))
    expect(at('guide')).toBeLessThan(at('pick'))
    // The participant's screens take a world's name, line and look; its `why` stays in the lab.
    expect(/\.why\b/.test(src('src/features/research/Why.tsx'))).toBe(false)
    expect(/\.why\b/.test(src('src/features/research/study.ts'))).toBe(false)
  })

  it('sorts nobody into a kind of person, and asks about the person last and by choice', () => {
    const kinds = /\b(achiever|competitor|explorer|socialis|introvert|extrovert|type of athlete|personality type)/i
    for (const s of STEPS) expect(kinds.test([s.ask, s.hint ?? '', ...('options' in s ? s.options.map((o) => o.label) : [])].join(' ')), s.id).toBe(false)
    for (const id of ['athlete', 'age', 'gender', 'contact']) expect(at(id), id).toBeGreaterThan(at('wish'))
    // Adults only: there is no age below 18 to choose, and agreeing says so.
    expect(stepById.age.kind === 'one' && stepById.age.options[0].id).toBe('18-24')
    expect(CONSENT).toMatch(/18 or older/)
    expect(CONSENT_VERSION.startsWith(STUDY)).toBe(true)
    // Nothing but choosing among the worlds has to be answered.
    for (const s of STEPS) if (s.kind === 'text' || s.kind === 'one' || s.kind === 'many') expect(answered(s, undefined, { picked: [], ranking: [] }), s.id).toBe(false)
  })

  it('goes into, ranks and combines only what was chosen', () => {
    const kinds = (picked: string[]) => pathOf(picked).map((s) => s.kind)
    expect(kinds([])).not.toContain('explore')
    expect(kinds([])).not.toContain('rank')
    expect(kinds([])).not.toContain('blend')
    expect(kinds(['flow'])).toContain('explore')
    expect(kinds(['flow'])).not.toContain('rank')
    expect(kinds(['flow'])).toContain('blend')
    expect(kinds(['flow', 'stillness'])).toContain('rank')
    expect(rankingOf(['stillness'], ['flow', 'stillness', 'phoenix'])).toEqual(['stillness', 'flow', 'phoenix'])
    expect(rankingOf(['gone', 'flow'], ['flow', 'stillness'])).toEqual(['flow', 'stillness'])
  })

  it('shows the universes being sketched, each with a still for both characters', () => {
    expect(WORLDS.length).toBeGreaterThanOrEqual(6)
    for (const w of WORLDS) {
      expect(w.kind, w.id).toBe('sketch')
      for (const who of ['male', 'female']) expect(existsSync(resolve(root, `public/research/${w.id}-${who}.jpg`)), `${w.id}-${who}.jpg: run npm run research:stills`).toBe(true)
    }
  })

  it('shows the worlds in an order of each participant’s own, the same each time they look', () => {
    const a = shuffled('a-session').map((w) => w.id), b = shuffled('another-session').map((w) => w.id)
    expect(shuffled('a-session').map((w) => w.id)).toEqual(a)
    expect([...a].sort()).toEqual(WORLDS.map((w) => w.id).sort())
    expect(a).not.toEqual(b)
    // Over many participants no world keeps the first place.
    const first = new Set(Array.from({ length: 200 }, (_, i) => shuffled(`session-${i}`)[0].id))
    expect(first.size).toBe(WORLDS.length)
  })

  it('sends a response in structure: who, which session, consent, answers, choices, order, how far', () => {
    const s: Session = {
      ...begin('alumni'), consent: true, step: 9, status: 'completed', seconds: 301.4,
      answers: { start: { text: '  A friend took me along  ' }, stay: { text: '   ' }, often: { choice: '3-4' }, hard: { choices: ['time'], text: '' }, 'feel.flow': { choice: 'love' } },
      picked: ['flow', 'stillness'], tapped: ['stillness'], rejected: ['arena'], blend: { place: 'stillness', aura: 'flow' },
      invited: true, pending: { name: 'Sam', email: 'sam@example.org' },
    }
    const row = rowOf(s)
    expect(row).toMatchObject({ id: s.id, participant: s.participant, study: STUDY, source: 'alumni', consent: true, consentVersion: CONSENT_VERSION, status: 'completed', step: 9, seconds: 301, picked: ['flow', 'stillness'], ranking: ['stillness', 'flow'], rejected: ['arena'], blend: { place: 'stillness', aura: 'flow' } })
    expect(row.steps).toBe(pathOf(s.picked).length)
    expect(row.id).not.toBe(row.participant)
    // Trimmed, and an answer that says nothing is left out.
    expect(row.answers).toEqual({ start: { text: 'A friend took me along' }, often: { choice: '3-4' }, hard: { choices: ['time'] }, 'feel.flow': { choice: 'love' } })
    // A name and an address are never part of a response: they go apart, if at all.
    expect(JSON.stringify(row)).not.toMatch(/sam/i)
    // Every field sent is one the database function reads (0020).
    const sql = src('supabase/migrations/0020_research.sql')
    for (const key of Object.keys(row)) expect(sql.includes(`'${key}'`), key).toBe(true)
  })

  it('reads an answer back in the words that were tapped', () => {
    expect(inWords(stepById.often, { choice: '3-4' })).toBe('Three or four times')
    expect(inWords(stepById.hard, { choices: ['time', 'energy'], text: 'Shift work' })).toBe('Time, Energy · Shift work')
    expect(inWords(stepById.start, undefined)).toBe('')
  })

  it('is kept apart from training: the participant’s side reads no athlete, and nothing in the scoring reads it', () => {
    for (const f of ['Why.tsx', 'session.ts', 'study.ts']) expect(/@\/data\/(store|hooks)|@\/domain\/scoring/.test(src(`src/features/research/${f}`)), f).toBe(false)
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]))
    for (const f of walk(resolve(root, 'src/domain'))) expect(/features\/research|research_/.test(readFileSync(f, 'utf8')), f).toBe(false)
    // Not a table the sync engine carries, so it never travels with someone's training.
    expect(/research/.test(src('src/data/cloud/rows.ts'))).toBe(false)
  })
})

describe('what is known about why people train', () => {
  it('gives every finding somewhere it comes from, and says how far to trust it', () => {
    expect(new Set(KNOWN.map((k) => k.id)).size).toBe(KNOWN.length)
    for (const k of KNOWN) {
      expect(k.points.length, k.id).toBeGreaterThan(1)
      expect(k.sources.length, k.id).toBeGreaterThan(0)
      for (const s of k.sources) expect(s.url, k.id).toMatch(/^https:\/\//)
    }
    expect(LIMITS.length).toBeGreaterThan(2)
  })
})
