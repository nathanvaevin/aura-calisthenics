/**
 * Made-up research responses for the sample world, so the research part of the hub can be looked at and checked
 * without a server. Nothing here is anyone's answer: every screen that shows them says "Sample data". The same
 * responses every time (a seeded generator); only their dates move with today.
 */
import { STEPS, STUDY, CONSENT_VERSION, WORLDS, pathOf, shuffled, type Answer } from '@/features/research/study'
import type { StoredContact, StoredResponse } from '@/features/research/stored'

const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const uuid = (kind: number, i: number) => `00000000-0000-4000-8000-${kind.toString(16).padStart(4, '0')}${i.toString(16).padStart(8, '0')}`

const POOL: Record<string, string[]> = {
  start: ['A friend took me to the bars in the park.', 'I wanted to feel strong again after an injury.', 'I saw someone hold a handstand and wanted that.', 'I sat too much and my back hurt.', 'I needed something that was mine.', 'I wanted to get stronger without a gym.', 'My doctor told me to move more.', 'I was bored of running.', 'I wanted to keep up with my children.'],
  stay: ['Seeing progress, even small steps.', 'The people I train with.', 'It clears my head.', 'I like learning a new skill.', 'The feeling after a session.', 'Small steps add up and I can see it.', 'My body feels ten years younger.', 'It is the one hour that is only mine.', 'I do not want to lose what I have built.'],
  good: ['I held a handstand longer than before.', 'Nothing hurt and I had energy.', 'We trained outside with the group.', 'I did not look at my phone once.', 'I finally got my first pull-up.', 'My coach saw what I could not see.', 'I slept well and it showed.', 'I tried something I was afraid of.'],
  goal: ['A press to handstand.', 'A clean muscle-up.', 'Ten pull-ups in a row.', 'A free handstand for thirty seconds.', 'To train three times a week without pain.', 'A front lever.', 'To still be doing this.', 'A handstand push-up.', 'The splits.'],
  missing: ['A quiet forest in the morning.', 'A workshop where I build things with my hands.', 'A mountain hut after a long climb.', 'Somewhere by the sea with a storm coming.', 'A city at night seen from above.', 'A garden that I look after.', 'A dojo with wooden floors.', 'A long road and a small bag.', 'Somewhere under water.'],
  wish: ['Tell me what to train today.', 'Show me my progress over a year.', 'Help me train with other people.', 'Remind me gently when I stop.', 'Show me progress in small steps.', 'Explain why an exercise is in my plan.', 'Let me film myself and compare.', 'Make it work without a signal, in the park.', 'Tell me when to rest.'],
  hard: ['Shift work', 'Young children at home', 'A sore wrist'],
  love: ['This feels like me.', 'I like how it grows.', 'The light is beautiful.', 'Calm, I would stay here.', 'I want to see the last stage for real.'],
  like: ['It moves. I like that nothing is hurried.', 'Nice, but I would want more to do in it.', 'I like the place more than the light.', 'Good, a little quiet for me.'],
  no: ['Too busy for me.', 'Too dark for me.', 'It feels like someone else’s place.', 'I do not see myself here.'],
  reject: ['Too slow for me.', 'It feels like a competition.', 'Too dark.', 'I train to get away from crowds.'],
}
const SOURCES = [null, null, null, 'alumni', 'alumni', 'insta', 'gym']
const NAMES = ['Sam', 'Noor', 'Jules', 'Mika', 'Robin', 'Alex B.']

/**
 * About 28 responses and 6 people who asked to be invited, plus two test runs. Two of the contacts say which
 * account is theirs, when ids of sample-world athletes are given.
 */
export function sampleResearch(athleteIds: string[] = [], now = new Date()): { responses: StoredResponse[]; contacts: StoredContact[] } {
  const responses: StoredResponse[] = [], contacts: StoredContact[] = []
  // How much each world pulls, so the sample has something to compare: not the same for every world.
  const pull = Object.fromEntries(WORLDS.map((w, i) => [w.id, 0.14 + 0.42 * rng(900 + i)()]))
  for (let i = 0; i < 30; i++) {
    const r = rng(1000 + i * 7919), pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)]
    const id = uuid(0xa, i + 1), participant = uuid(0xb, i + 1), test = i >= 28
    const order = shuffled(id).map((w) => w.id)
    // What they would choose, had they come that far: the first in their order pulls a little more.
    let picked = order.filter((w, at) => r() < pull[w] + (at === 0 ? 0.18 : 0)).slice(0, 5)
    if (i % 11 === 5) picked = []
    const finished = test || i % 4 !== 3
    const fullPath = pathOf(picked)
    const pickAt = fullPath.findIndex((s) => s.kind === 'pick')
    // An unfinished one stops somewhere: early, at the worlds, or late.
    const stopAt = finished ? fullPath.length : [1, 3, pickAt, pickAt + 1, fullPath.length - 4, fullPath.length - 2][i % 6]
    if (!finished && stopAt <= pickAt) picked = []
    const path = pathOf(picked), step = finished ? path.length : Math.min(stopAt, path.length - 1)
    const answers: Record<string, Answer> = {}
    const seenStep = (stepId: string) => { const at = path.findIndex((s) => s.id === stepId); return at >= 0 && (finished || at < step) }
    for (const s of STEPS) {
      if (!seenStep(s.id)) continue
      if (s.kind === 'text') { if (r() < 0.78) answers[s.id] = { text: pick(POOL[s.id] ?? POOL.wish) } }
      else if (s.kind === 'one') { if (r() < (s.id === 'gender' || s.id === 'age' ? 0.8 : 0.95)) answers[s.id] = { choice: pick(s.options).id } }
      else if (s.kind === 'many') {
        const n = 1 + Math.floor(r() * Math.min(s.max ?? 3, 3)), chosen = [...new Set(Array.from({ length: n }, () => pick(s.options).id))]
        answers[s.id] = { choices: chosen, ...(s.other && r() < 0.15 ? { text: pick(POOL.hard) } : {}) }
      } else if (s.kind === 'guide') { answers.guide = { choice: r() < 0.5 ? 'female' : 'male' }; answers.seen = { choice: r() < 0.85 ? '3d' : 'stills' } }
      else if (s.kind === 'pick') answers.order = { choices: order }
      else if (s.kind === 'explore') for (const w of picked) { const choice = r() < 0.45 ? 'love' : r() < 0.75 ? 'like' : 'no'; answers[`feel.${w}`] = { choice, ...(r() < 0.3 ? { text: pick(POOL[choice]) } : {}) } }
    }
    const passed = (kind: string) => { const at = path.findIndex((s) => s.kind === kind); return at >= 0 && (finished || at < step) }
    const ranking = passed('rank') || (picked.length === 1 && passed('explore')) ? [...picked].sort((a, b) => (answers[`feel.${a}`]?.choice === 'love' ? 0 : 1) - (answers[`feel.${b}`]?.choice === 'love' ? 0 : 1) || pull[b] - pull[a]) : []
    const blend = passed('blend') && picked.length ? { place: ranking[0] ?? picked[0], aura: pick(r() < 0.6 ? picked : order) } : null
    const rejected = passed('reject') && r() < 0.45 ? [pick(order.filter((w) => !picked.includes(w)))] : []
    if (rejected.length && r() < 0.6) answers.reject = { text: pick(POOL.reject) }
    const started = new Date(now.getTime() - (0.2 + (i * 37 % 97) / 9.7) * 86400000 - r() * 3600000)
    const seconds = finished ? Math.round(230 + r() * 320) : Math.round(20 + step * (14 + r() * 12))
    responses.push({
      id, participant_id: participant, study: STUDY, status: finished ? 'completed' : 'started', consent: true, consent_version: CONSENT_VERSION, consent_at: started.toISOString(),
      step, steps: path.length, answers, picked: passed('pick') || finished ? picked : [], ranking, rejected, blend,
      source: test ? 'test' : SOURCES[i % SOURCES.length], seconds,
      started_at: started.toISOString(), updated_at: new Date(started.getTime() + seconds * 1000).toISOString(), submitted_at: finished ? new Date(started.getTime() + seconds * 1000).toISOString() : null,
    })
    if (finished && !test && contacts.length < NAMES.length && i % 3 === 0) {
      const n = contacts.length
      contacts.push({ participant_id: participant, study: STUDY, name: NAMES[n], email: `${NAMES[n].toLowerCase().replace(/[^a-z]/g, '')}@example.org`, athlete_id: n < 2 ? athleteIds[n] ?? null : null, invite: true, created_at: new Date(started.getTime() + seconds * 1000).toISOString() })
    }
  }
  return { responses: responses.sort((a, b) => b.started_at.localeCompare(a.started_at)), contacts }
}
