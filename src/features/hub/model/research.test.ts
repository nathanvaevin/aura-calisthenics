import { describe, expect, it } from 'vitest'
import { STEPS, WORLDS, pathOf, stepById } from '@/features/research/study'
import type { StoredContact, StoredResponse } from '@/features/research/stored'
import { counted } from '../data/researchData'
import { FEW, crossTab, fewNote, ideasOf, minutes, openAnswers, positionCheck, questionStats, reached, responseView, summary, terms, toCsv, worldStats } from './research'
import { sampleResearch } from './researchSample'

const base = (id: string, more: Partial<StoredResponse> = {}): StoredResponse => ({
  id, participant_id: `p-${id}`, study: 'why-1', status: 'started', consent: true, consent_version: 'why-1 · 2026-12-12', consent_at: '2026-12-10T09:00:00Z',
  step: 0, steps: 18, answers: {}, picked: [], ranking: [], rejected: [], blend: null, source: null, seconds: null,
  started_at: '2026-12-10T09:00:00Z', updated_at: '2026-12-10T09:05:00Z', submitted_at: null, ...more,
})
const full = (picked: string[]) => pathOf(picked).length

// Four people, worked out by hand below, and one test run of the owner's that never counts.
const A = base('a', {
  status: 'completed', step: full(['flow', 'stillness', 'phoenix']), steps: full(['flow', 'stillness', 'phoenix']), seconds: 300, source: 'alumni', submitted_at: '2026-12-10T09:05:00Z',
  picked: ['flow', 'stillness', 'phoenix'], ranking: ['stillness', 'flow', 'phoenix'], rejected: ['arena'], blend: { place: 'stillness', aura: 'flow' },
  answers: {
    start: { text: 'A friend took me to the bars.' }, good: { text: 'Small steps, and I could see progress.' }, hard: { choices: ['time', 'energy'], text: 'Shift work' },
    often: { choice: '3-4' }, age: { choice: '25-34' }, athlete: { choice: 'yes' }, guide: { choice: 'female' }, seen: { choice: '3d' },
    order: { choices: ['flow', 'arena', 'stillness'] }, 'feel.flow': { choice: 'love', text: 'It moves.' }, 'feel.stillness': { choice: 'like' }, 'feel.phoenix': { choice: 'no' },
    reject: { text: 'Too loud for me.' }, missing: { text: 'A quiet forest.' }, wish: { text: 'Show me progress in small steps.' },
  },
})
const B = base('b', {
  status: 'completed', step: full(['flow']), steps: full(['flow']), seconds: 500, started_at: '2026-12-11T10:00:00Z', submitted_at: '2026-12-11T10:09:00Z',
  picked: ['flow'], ranking: ['flow'], blend: { place: 'flow', aura: 'flow' },
  answers: { start: { text: 'I wanted to see progress.' }, hard: { choices: ['time'] }, often: { choice: '3-4' }, age: { choice: '35-44' }, athlete: { choice: 'no' }, guide: { choice: 'male' }, order: { choices: ['stillness', 'flow'] }, 'feel.flow': { choice: 'love' } },
})
// Stopped on the fourth question (index 3: "What gets in the way?"), having answered the first.
const C = base('c', { step: 3, steps: full([]), seconds: 60, started_at: '2026-12-11T12:00:00Z', updated_at: '2026-12-11T12:01:00Z', answers: { start: { text: 'To get stronger.' } } })
// Finished with no world chosen: the steps inside a world never came up.
const D = base('d', { status: 'completed', step: full([]), steps: full([]), seconds: 200, source: 'alumni', started_at: '2026-12-11T15:00:00Z', submitted_at: '2026-12-11T15:04:00Z', answers: { often: { choice: '1-2' }, athlete: { choice: 'yes' }, order: { choices: ['phoenix', 'flow'] } } })
const T = base('t', { status: 'completed', step: full(['phoenix']), steps: full(['phoenix']), source: 'test', picked: ['phoenix'], ranking: ['phoenix'], seconds: 30, submitted_at: '2026-12-09T09:00:00Z' })
const ALL = [A, B, C, D, T], ROWS = counted(ALL)
const CONTACTS: StoredContact[] = [
  { participant_id: 'p-a', study: 'why-1', name: 'Sam', email: 'sam@example.org', athlete_id: 'ath-1', invite: true, created_at: '2026-12-10T09:06:00Z' },
  { participant_id: 'p-t', study: 'why-1', name: 'Me', email: 'me@example.org', athlete_id: null, invite: true, created_at: '2026-12-09T09:06:00Z' },
]

describe('research: the whole study', () => {
  it('leaves the owner’s test runs out of everything', () => {
    expect(ROWS.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd'])
    const s = summary(ROWS, CONTACTS)
    expect(s.started).toBe(4)
    expect(s.completed).toBe(3)
    expect(s.rate).toBe(75)
    // 200, 300, 500: the middle one.
    expect(s.medianSeconds).toBe(300)
    // The test run's contact is not one of the people counted.
    expect(s.invited).toBe(1)
    expect(s.last).toBe('2026-12-11T15:00:00Z')
  })

  it('counts where answers came from, and by day', () => {
    const s = summary(ROWS)
    expect(s.bySource).toEqual([{ id: 'alumni', label: 'alumni', count: 2 }, { id: 'direct', label: 'The plain link', count: 2 }])
    expect(s.byDay.map((d) => [d.started, d.completed])).toEqual([[1, 1], [3, 2]])
  })

  it('says how many got as far as each step, and where the unfinished stopped', () => {
    const drop = Object.fromEntries(summary(ROWS).dropOff.map((d) => [d.stepId, d]))
    expect(drop.start).toMatchObject({ reached: 4, n: 4, stopped: 0 })
    expect(drop.hard).toMatchObject({ reached: 4, stopped: 1 })
    expect(drop.goal).toMatchObject({ reached: 3, n: 4 })
    // Inside a world: A and B went in; C had not come to the worlds yet, so it could still have; D chose none.
    expect(drop.explore).toMatchObject({ reached: 2, n: 3 })
    // An order is only asked for with two or more worlds: A.
    expect(drop.rank).toMatchObject({ reached: 1, n: 2 })
    expect(drop.contact).toMatchObject({ reached: 3 })
    expect(reached(C, 'hard')).toBe(true)
    expect(reached(C, 'goal')).toBe(false)
    expect(reached(D, 'explore')).toBe(false)
  })

  it('has no rate and no median with nothing to take them from', () => {
    const s = summary([])
    expect([s.rate, s.medianSeconds, s.last]).toEqual([null, null, null])
    expect(summary([C]).medianSeconds).toBeNull()
  })
})

describe('research: one question', () => {
  it('counts choices as a share of those who answered', () => {
    const q = questionStats(stepById.often, ROWS)
    expect(q.reached).toBe(3)
    expect(q.answered).toBe(3)
    const by = Object.fromEntries(q.options.map((o) => [o.id, o]))
    expect(by['3-4']).toMatchObject({ count: 2, label: 'Three or four times' })
    expect(by['3-4'].share).toBeCloseTo(66.67, 1)
    expect(by['1-2'].count).toBe(1)
    expect(by['5+']).toMatchObject({ count: 0, share: 0 })
  })

  it('keeps several answers and what was written beside them', () => {
    const q = questionStats(stepById.hard, ROWS)
    // C stopped on this question without answering it: reached, not answered.
    expect([q.reached, q.answered]).toEqual([4, 2])
    expect(q.options.find((o) => o.id === 'time')).toMatchObject({ count: 2, share: 100 })
    expect(q.options.find((o) => o.id === 'energy')).toMatchObject({ count: 1, share: 50 })
    expect(q.other).toEqual([{ responseId: 'a', text: 'Shift work', at: '2026-12-10T09:05:00Z' }])
  })

  it('lists written answers as written, newest first', () => {
    const q = questionStats(stepById.start, ROWS)
    expect(q.answered).toBe(3)
    expect(q.answers.map((a) => a.responseId)).toEqual(['c', 'b', 'a'])
    expect(q.answers[2].text).toBe('A friend took me to the bars.')
  })

  it('counts who showed the worlds', () => {
    const q = questionStats(stepById.guide, ROWS)
    expect(q.options.map((o) => [o.id, o.count])).toEqual([['female', 1], ['male', 1]])
  })
})

describe('research: the worlds', () => {
  const stats = worldStats(ROWS), by = Object.fromEntries(stats.map((w) => [w.id, w]))

  it('has every world, the most picked first', () => {
    expect(stats.length).toBe(WORLDS.length)
    expect(stats[0].id).toBe('flow')
  })

  it('counts picks of those who saw the gallery', () => {
    // A, B and D came to the gallery; C did not.
    expect(by.flow).toMatchObject({ shown: 3, picked: 2, love: 2, like: 0, no: 0, blendPlace: 1, blendAura: 2 })
    expect(by.flow.pickRate).toBeCloseTo(66.67, 1)
    expect(by.stillness).toMatchObject({ picked: 1, first: 1, like: 1, blendPlace: 1 })
    expect(by.phoenix).toMatchObject({ picked: 1, no: 1 })
    expect(by.arena).toMatchObject({ picked: 0, rejected: 1, pickRate: 0 })
  })

  it('reads a place in the order only where there was an order', () => {
    // A put flow second of three; B's single world is no order.
    expect(by.flow).toMatchObject({ first: 1, ranked: 1, meanRank: 2 })
    expect(by.stillness.meanRank).toBe(1)
    expect(by.arena.meanRank).toBeNull()
  })

  it('keeps the notes written inside a world', () => {
    expect(by.flow.notes).toEqual([{ responseId: 'a', text: 'It moves.', feeling: 'love' }])
  })

  it('shows how often a world stood first and was then picked', () => {
    expect(by.flow).toMatchObject({ shownFirst: 1, pickedWhenFirst: 1 })
    expect(by.stillness).toMatchObject({ shownFirst: 1, pickedWhenFirst: 0 })
    expect(by.phoenix).toMatchObject({ shownFirst: 1, pickedWhenFirst: 0 })
    const p = positionCheck(ROWS)
    expect([p.first, p.pickedWhenFirst]).toEqual([3, 1])
    expect(p.rateWhenFirst).toBeCloseTo(33.33, 1)
    // 4 picks of 3 people × every world.
    expect(p.rateOverall).toBeCloseTo((100 * 4) / (3 * WORLDS.length), 5)
  })

  it('says when there is too little to compare', () => {
    expect(fewNote(3)).toMatch(/Too few to compare: 3 answers/)
    expect(fewNote(0)).toBe('No answers yet.')
    expect(fewNote(FEW)).toBeNull()
  })
})

describe('research: groups beside each other', () => {
  it('splits by one question and counts another', () => {
    const t = crossTab(ROWS, 'athlete', 'often')
    const yes = t.groups.find((g) => g.id === 'yes')!, no = t.groups.find((g) => g.id === 'no')!
    expect([yes.n, yes.answered]).toEqual([2, 2])
    expect(yes.tally.find((o) => o.id === '3-4')).toMatchObject({ count: 1, share: 50 })
    expect(yes.tally.find((o) => o.id === '1-2')).toMatchObject({ count: 1, share: 50 })
    expect(no.tally.find((o) => o.id === '3-4')).toMatchObject({ count: 1, share: 100 })
    expect(t.unanswered).toBe(1)
  })

  it('flags a group too small to read', () => {
    expect(crossTab(ROWS, 'athlete', 'often').groups.every((g) => g.few)).toBe(true)
    const six = Array.from({ length: 6 }, (_, i) => base(`x${i}`, { status: 'completed', step: full([]), steps: full([]), answers: { athlete: { choice: 'yes' } } }))
    expect(crossTab(six, 'athlete', 'often').groups.find((g) => g.id === 'yes')).toMatchObject({ n: 6, few: false, answered: 0 })
  })

  it('compares the worlds picked and the world put first', () => {
    const picked = crossTab(ROWS, 'athlete', 'picked').groups.find((g) => g.id === 'yes')!
    // A and D: both saw the gallery, A picked flow.
    expect(picked.answered).toBe(2)
    expect(picked.tally.find((o) => o.id === 'flow')).toMatchObject({ count: 1, share: 50 })
    const top = crossTab(ROWS, 'guide', 'top').groups
    expect(top.find((g) => g.id === 'female')!.tally.find((o) => o.id === 'stillness')!.count).toBe(1)
    expect(top.find((g) => g.id === 'male')!.tally.find((o) => o.id === 'flow')!.count).toBe(1)
  })
})

describe('research: everything written', () => {
  it('gives every written answer, untouched', () => {
    const open = openAnswers(ROWS)
    expect(open.filter((a) => a.responseId === 'a').map((a) => a.stepId)).toEqual(['start', 'good', 'hard', 'feel.flow', 'reject', 'missing', 'wish'])
    expect(open.find((a) => a.stepId === 'feel.flow')).toMatchObject({ ask: 'Inside The Flow', text: 'It moves.' })
    expect(open.find((a) => a.stepId === 'hard')!.ask).toMatch(/something else/)
    expect(open.length).toBe(9)
    expect(ideasOf(ROWS).map((a) => a.stepId)).toEqual(['feel.flow', 'reject', 'missing', 'wish'])
  })

  it('does not change the responses it reads', () => {
    const before = JSON.stringify(ALL)
    summary(ROWS, CONTACTS); worldStats(ROWS); openAnswers(ROWS); crossTab(ROWS, 'age', 'picked'); STEPS.forEach((s) => questionStats(s, ROWS)); ROWS.forEach((r) => responseView(r)); toCsv(ROWS, CONTACTS)
    expect(JSON.stringify(ALL)).toBe(before)
  })

  it('counts words that come back in different responses', () => {
    const t = terms(openAnswers(ROWS))
    const progress = t.find((x) => x.term === 'progress')!
    // A wrote it twice and B once: two responses, not three.
    expect(progress.count).toBe(2)
    expect(progress.responseIds.sort()).toEqual(['a', 'b'])
    // "small steps" is in two answers of the same person: one response, so it does not come back.
    expect(t.find((x) => x.term === 'small steps')).toBeUndefined()
    expect(terms(openAnswers(ROWS), 1).find((x) => x.term === 'small steps')!.count).toBe(1)
    // Common words are left out.
    expect(t.find((x) => x.term === 'the' || x.term === 'and')).toBeUndefined()
    expect(t[0].count).toBeGreaterThanOrEqual(t[t.length - 1].count)
  })
})

describe('research: one response, complete', () => {
  it('reads in the study’s order, in the person’s words', () => {
    const v = responseView(A, CONTACTS[0])
    expect(v.steps.map((s) => s.stepId)).toEqual(STEPS.map((s) => s.id))
    const by = Object.fromEntries(v.steps.map((s) => [s.stepId, s]))
    expect(by.start).toMatchObject({ state: 'answered', inWords: 'A friend took me to the bars.' })
    expect(by.stay.state).toBe('skipped')
    expect(by.hard.inWords).toBe('Time, Energy · Shift work')
    expect(by.guide.inWords).toBe('The female character')
    expect(by.pick.inWords).toBe('The Flow, The Stillness, The Phoenix')
    expect(by.explore.inWords).toBe('The Flow: Love it · It moves.; The Stillness: Like it; The Phoenix: Not for me')
    expect(by.rank.inWords).toBe('1. The Stillness  2. The Flow  3. The Phoenix')
    expect(by.blend.inWords).toBe('The place of The Stillness, the light of The Flow')
    expect(by.reject.inWords).toBe('The Arena · Too loud for me.')
    expect(by.contact.inWords).toBe('Asked to be invited')
    expect(v.worlds.map((w) => [w.name, w.feeling, w.rank])).toEqual([['The Flow', 'Love it', 2], ['The Stillness', 'Like it', 1], ['The Phoenix', 'Not for me', 3]])
    expect(v.order).toEqual(['The Flow', 'The Arena', 'The Stillness'])
    expect(v.contact).toEqual({ name: 'Sam', email: 'sam@example.org', athleteId: 'ath-1', invite: true })
    expect([v.seen, v.source, v.consentVersion]).toEqual(['The live worlds', 'alumni', 'why-1 · 2026-12-12'])
  })

  it('tells skipped from not reached from never shown', () => {
    const c = Object.fromEntries(responseView(C).steps.map((s) => [s.stepId, s.state]))
    expect([c.start, c.stay, c.hard, c.goal, c.explore, c.contact]).toEqual(['answered', 'skipped', 'stopped', 'not reached', 'not reached', 'not reached'])
    const d = Object.fromEntries(responseView(D).steps.map((s) => [s.stepId, s]))
    expect(d.pick.inWords).toBe('None of these')
    expect([d.explore.state, d.rank.state, d.blend.state]).toEqual(['not shown', 'not shown', 'not shown'])
    expect(d.reject.inWords).toBe('No, they are all fine')
    expect(d.contact.inWords).toBe('No name left')
    expect(responseView(D).contact).toBeNull()
  })

  it('writes a table to download, one line a response, commas and quotes kept safe', () => {
    const csv = toCsv([A, base('q', { answers: { start: { text: 'He said "go", and I went' } } })], CONTACTS).split('\n')
    expect(csv.length).toBe(3)
    expect(csv[0].startsWith('id,status,started_at')).toBe(true)
    expect(csv[1]).toContain('"Time, Energy · Shift work"')
    expect(csv[2]).toContain('"He said ""go"", and I went"')
    expect(minutes(300)).toBe('5 min')
    expect(minutes(45)).toBe('45 s')
    expect(minutes(null)).toBe('–')
  })
})

describe('research: the sample world’s made-up responses', () => {
  const now = new Date('2026-12-12T12:00:00Z')
  const s = sampleResearch(['ath-1', 'ath-2'], now)

  it('is the same every time, and varied', () => {
    expect(JSON.stringify(sampleResearch(['ath-1', 'ath-2'], now))).toBe(JSON.stringify(s))
    const real = counted(s.responses)
    expect(real.length).toBe(28)
    expect(s.responses.length - real.length).toBe(2)
    const sum = summary(real, s.contacts)
    expect(sum.completed).toBeGreaterThan(15)
    expect(sum.completed).toBeLessThan(28)
    expect(sum.bySource.length).toBeGreaterThanOrEqual(3)
    expect(new Set(summary(real).dropOff.filter((d) => d.stopped).map((d) => d.stepId)).size).toBeGreaterThanOrEqual(3)
    expect(new Set(real.map((r) => r.answers.order?.choices?.[0]).filter(Boolean)).size).toBeGreaterThan(3)
    expect(worldStats(real).filter((w) => w.picked > 0).length).toBeGreaterThan(8)
  })

  it('is shaped like what the server holds', () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    for (const r of s.responses) {
      expect(uuid.test(r.id) && uuid.test(r.participant_id)).toBe(true)
      expect(r.steps).toBe(pathOf(r.picked).length)
      expect(r.step).toBeLessThanOrEqual(r.steps)
      expect(r.status === 'completed').toBe(r.step === r.steps && !!r.submitted_at)
      expect(r.picked.every((id) => WORLDS.some((w) => w.id === id))).toBe(true)
      expect([...r.ranking].sort()).toEqual(r.ranking.length ? [...r.picked].sort() : [])
      expect(new Date(r.started_at).getTime()).toBeLessThan(now.getTime())
    }
  })

  it('has six people who asked to be invited, two of them saying which account is theirs', () => {
    expect(s.contacts.length).toBe(6)
    expect(s.contacts.map((c) => c.athlete_id).filter(Boolean)).toEqual(['ath-1', 'ath-2'])
    expect(sampleResearch([], now).contacts.every((c) => c.athlete_id === null)).toBe(true)
    const ids = new Set(counted(s.responses).filter((r) => r.status === 'completed').map((r) => r.participant_id))
    expect(s.contacts.every((c) => ids.has(c.participant_id) && /@example\.org$/.test(c.email!))).toBe(true)
  })
})
