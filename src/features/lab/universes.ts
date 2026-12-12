/**
 * The universes being sketched (the owner's third brief of the Master Pack, 2026-12-08; VISUALS.md §17), and the
 * four that exist, described the same way so they can be looked at side by side. Plain data and rules.
 *
 * A universe is described by its qualities, never by a kind of athlete: someone picks what they like the look of.
 * Each has a `why` (the owner's request, 2026-12-12): the reason for training it is made around, in the words
 * someone might use for it. A reason is not a kind of person: anyone may have it, and most people have several.
 * `IDEAS` are reasons no universe is made around yet, told far enough to choose between and no further.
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
/** What a universe is made around: a reason for training, never a kind of person. */
export interface LabWhy {
  /** The idea, in a sentence. */
  idea: string
  /** The reason, as someone might say it. */
  says: [string, string, string]
  /** What the universe gives back for it. */
  gives: string
  /** What is known about this reason, and how well (VISUALS.md §17 names the sources). */
  known: string
}

export interface LabUniverse {
  id: string
  /** Being sketched, or with athletes today. */
  kind: 'sketch' | 'today'
  season?: boolean
  name: string
  line: string
  qualities: [string, string, string]
  why: LabWhy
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
    why: {
      idea: 'Training as a climb: there is always a next height, and you can see it from where you stand.',
      says: ['I want to master the hard skills.', 'I want to see how far I can get.', 'I want to know my next step.'],
      gives: 'A summit that comes nearer, and a terrace that is built up with every stage.',
      known: 'Mastery and challenge are among the first three reasons street workout athletes give, and one of the reasons that keep people training.',
    },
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
    why: {
      idea: 'Training as tending: patient work on a body that has to last a long time.',
      says: ['I want a body that stays healthy.', 'I would sooner do it properly than quickly.', 'I want training to be a habit, not a fight.'],
      gives: 'A grove that grows only as fast as you do, and loses nothing in a slow week.',
      known: 'Health is a reason that grows with age. It keeps people training when it is their own wish, and not when it is a warning.',
    },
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
    why: {
      idea: 'Training as exploring: what else can this body do?',
      says: ['I am curious what I can learn.', 'I get bored doing the same thing.', 'I want to train my own way, anywhere.'],
      gives: 'A map that fills in: every skill is somewhere you have been.',
      known: 'Freedom to train anywhere, free and at their own pace is what street workout athletes name. The usual questionnaires hardly ask about it.',
    },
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
    why: {
      idea: 'Training as coming back: after an injury, a hard year or a long time away.',
      says: ['I am starting again.', 'I want to feel strong and capable again.', 'I want to prove to myself that I did not give up.'],
      gives: 'Burnt ground that turns green: progress shown as recovery, never as a score to catch up with.',
      known: 'Feeling stronger, more capable and more confident is what people in strength training say keeps them at it. Coming back as a reason of its own is our reading, not a measured one.',
    },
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
  {
    id: 'flow', kind: 'sketch', name: 'The Flow', line: 'A river that finds its course.', qualities: ['Ease', 'Rhythm', 'Attention'],
    why: {
      idea: 'Training as attention: movement that takes all of you, until the thinking stops.',
      says: ['I want to lose myself in the movement.', 'I want to learn how my body works.', 'I want it to feel good, not only to count.'],
      gives: 'Water that finds its own course and runs to the sea. Nothing is hurried, and everything moves.',
      known: 'People who practise skills describe it often, and say a hard skill takes their whole attention. That it makes people stay has not been shown yet.',
    },
    universe: 'aura', variant: 'flow', finish: { skin: '#c79f7e', hair: '#1d3b44', accent: '#5fd8cc' }, glow: '#ffc27a',
    tokens: { '--accent': '#8fd9ff', '--accent-ink': '#04141c', ...type(NARROW, '500', 'none', '0.01em') },
    auras: aurasOf(['flo-0', 'flo-1', 'flo-2', 'flo-3']),
    place: (n) => `river@${n}`, grows: true,
    kit: [
      { name: 'Tide wraps', at: 1, piece: { file: 'leg-warmers', main: '#1f5a66', trim: '#bff3ea', pattern: 'stripes', covers: ['shins'] } },
      { name: 'Hand wraps', at: 2, piece: { file: 'gloves', main: '#1f5a66', trim: '#bff3ea', pattern: 'plain', covers: ['hands'] } },
      { name: 'Sea-glass cord', at: 3, piece: { file: 'ornament', main: '#8fe8e0', trim: '#ffffff', pattern: 'plain' } },
    ],
    stages: stagesOf([
      ['The spring', 'The grey before sunrise. One thread of water on smooth rock.', 'Where it starts: one thing, done with your whole attention.'],
      ['The stream', 'The thread is a stream now, and there are stones laid across it.', 'Three skills held to the standard. It has found its course.'],
      ['The river', 'Morning. The river is wide, and green has come along its banks.', 'Your Aura reaches Kindled. It carries you now.'],
      ['The sea', 'Through the gap in the hills: the sea, with the sun on it.', 'Your Aura reaches Luminous. Nothing is in the way.'],
    ]),
    voice: { morning: 'Ease into it', done: 'That flowed', stop: 'Let it rest for today?' },
    skin: SKETCH_SKINS.flow,
  },
  {
    id: 'stillness', kind: 'sketch', name: 'The Stillness', line: 'A lake that settles until it holds the sky.', qualities: ['Quiet', 'Space', 'Rest'],
    why: {
      idea: 'Training as rest for the head: an hour that nothing else gets into.',
      says: ['I train to clear my head.', 'I want to be calm, and to sleep well.', 'I want one quiet place that is mine.'],
      gives: 'Water that settles, stage by stage, until it holds the moon and every star.',
      known: 'Calm and a clear head are the third most named reason where people write about why they exercise, and a stronger one from midlife on. In yoga it is what people stay for, whatever they started for.',
    },
    universe: 'aura', variant: 'stillness', finish: { skin: '#b9a08f', hair: '#1c1e3a', accent: '#a8b8ff' }, glow: '#ffb86a',
    tokens: { '--accent': '#c2ccff', '--accent-ink': '#0b0c22', ...type(SERIF, '400', 'none', '0.02em') },
    auras: aurasOf(['sti-0', 'sti-1', 'sti-2', 'sti-3']),
    place: (n) => `lake@${n}`, grows: true,
    kit: [
      { name: 'Quiet socks', at: 1, piece: { file: 'socks', main: '#2a2e5a', trim: '#c2ccff', pattern: 'plain', covers: ['feet'] } },
      { name: 'Evening shawl', at: 2, piece: { file: 'shawl', main: '#3a3f7a', trim: '#e6ecff', pattern: 'knit', covers: ['shoulders'] } },
      { name: 'Lantern cord', at: 3, piece: { file: 'ornament', main: '#ffb86a', trim: '#fff6e2', pattern: 'plain' } },
    ],
    stages: stagesOf([
      ['Rain on the lake', 'An overcast evening. Rain rings the water, and the wind is in it.', 'Where you arrive: with the day still on you.'],
      ['The rain stops', 'Mist lies on the water, and two lanterns are lit at the end of the jetty.', 'Three skills held to the standard. It is getting quieter.'],
      ['A clear evening', 'The sky has cleared. Lights float on the water, and the moon is coming up.', 'Your Aura reaches Kindled. There is room in your head here.'],
      ['The second sky', 'Night. The lake holds the moon and the stars, and hardly moves.', 'Your Aura reaches Luminous. Nothing needs to move.'],
    ]),
    voice: { morning: 'A quiet start', done: 'Quiet now', stop: 'Leave it here for today?' },
    skin: SKETCH_SKINS.stillness,
  },
  // Seven more (2026-12-12): the ideas the owner took up, each made of the same parts as those above.
  {
    id: 'circle', kind: 'sketch', name: 'The Circle', line: 'A park where the lights come on as people arrive.', qualities: ['Company', 'Warmth', 'Belonging'],
    why: {
      idea: 'Training as belonging: you come for the people, and the people keep you coming.',
      says: ['I train better with others.', 'I want to be part of a group.', 'I want someone to notice when I am not there.'],
      gives: 'A place that fills: the people you train with are what it is made of.',
      known: 'Training together is what gets many people started, and it comes back as a reason after forty. Most street workout athletes began through someone they knew.',
    },
    universe: 'aura', variant: 'circle', finish: { skin: '#c08f6c', hair: '#2a1c22', accent: '#ffb45a' }, glow: '#ffb04a',
    tokens: { '--accent': '#f7b267', '--accent-ink': '#1c1004', ...type(SERIF, '400', 'none', '-0.005em') },
    auras: aurasOf(['cir-0', 'cir-1', 'cir-2', 'cir-3']),
    place: (n) => `park@${n}`, grows: true,
    kit: [
      { name: 'Park beanie', at: 1, piece: { file: 'beanie', main: '#5a2f3c', trim: '#ffb45a', pattern: 'knit' } },
      { name: 'Chalk wraps', at: 2, piece: { file: 'gloves', main: '#e9e2d6', trim: '#ffb45a', pattern: 'plain', covers: ['hands'] } },
      { name: 'Crew scarf', at: 3, piece: { file: 'scarf', main: '#ff9a4a', trim: '#3a2a5a', pattern: 'stripes' } },
    ],
    stages: stagesOf([
      ['An empty park', 'Dusk. One lamp is lit over the bars, and nobody else has come yet.', 'Where it starts: you turned up.'],
      ['First company', 'Two more lamps are on, and two people are at the bars.', 'Three skills held to the standard. Someone saw you do it.'],
      ['Round the fire', 'There is chalk on the ground and a fire in a drum, and people stand round it.', 'Your Aura reaches Kindled. They keep a place for you now.'],
      ['A full square', 'Every lamp is lit, bulbs are strung between them, and the square is full.', 'Your Aura reaches Luminous. You are part of why they come.'],
    ]),
    voice: { morning: 'They are waiting for you', done: 'Good to have you here', stop: 'See everyone tomorrow?' },
    skin: SKETCH_SKINS.circle,
  },
  {
    id: 'arena', kind: 'sketch', name: 'The Arena', line: 'A floor with stands that fill.', qualities: ['Rivalry', 'Nerve', 'Occasion'],
    why: {
      idea: 'Training as a contest: you want to be measured against others, and to win.',
      says: ['I want to be the best in the group.', 'I train harder when it counts.', 'I want a day to be ready for.'],
      gives: 'An occasion: a floor, a crowd, and your name called.',
      known: 'The reason that differs most between people: strong for some, absent for most, and strongest in the young. A narrow universe, and it needs real rivals to mean anything.',
    },
    universe: 'aura', variant: 'arena', finish: { skin: '#b5876a', hair: '#1a1a1e', accent: '#ff5a4a' }, glow: '#ffc04a',
    tokens: { '--accent': '#ff5a4a', '--accent-ink': '#1c0503', ...type(POSTER, '400', 'uppercase', '0.03em') },
    auras: aurasOf(['are-0', 'are-1', 'are-2', 'are-3']),
    place: (n) => `hall@${n}`, grows: true,
    kit: [
      { name: 'Wrist tape', at: 1, piece: { file: 'gloves', main: '#f0ece8', trim: '#ff5a4a', pattern: 'plain', covers: ['hands'] } },
      { name: 'Warm-up socks', at: 2, piece: { file: 'socks', main: '#c8281c', trim: '#f0ece8', pattern: 'stripes', covers: ['feet'] } },
      { name: 'Wrist band', at: 3, piece: { file: 'ornament', main: '#ff5a4a', trim: '#ffffff', pattern: 'knit' } },
    ],
    stages: stagesOf([
      ['An empty hall', 'One lamp over a bare floor. The stands are empty.', 'Where every contest starts: nobody is watching yet.'],
      ['The floor', 'The floor is marked out, and the first rows have come to watch.', 'Three skills held to the standard. Now there is something to see.'],
      ['The stands fill', 'Banners hang, the house lights are up, and the stands are filling.', 'Your Aura reaches Kindled. They know your name here.'],
      ['Under every light', 'Every seat is taken, and every light is on you.', 'Your Aura reaches Luminous. This is the final.'],
    ]),
    voice: { morning: 'Game day', done: 'That one counts', stop: 'Save it for the final?' },
    skin: SKETCH_SKINS.arena,
  },
  {
    id: 'playground', kind: 'sketch', name: 'The Playground', line: 'A place built for trying things.', qualities: ['Play', 'Mischief', 'Invention'],
    why: {
      idea: 'Training as play: trying things because it is fun to find out.',
      says: ['I want to feel like a kid again.', 'I want to try things, not follow a plan.', 'If it is not fun I will not keep it up.'],
      gives: 'Things to climb, swing on and jump from, and more of them every stage.',
      known: 'Enjoyment is the reason with the strongest evidence for staying, and the first one street workout athletes give. Winter Wonderland has it for a season; nothing has it all year.',
    },
    universe: 'aura', variant: 'playground', finish: { skin: '#c08a62', hair: '#2a1c14', accent: '#ffd23f' }, glow: '#ffc04a',
    tokens: { '--accent': '#ffd23f', '--accent-ink': '#1a1402', ...type(NARROW, '600', 'none', '0em') },
    auras: aurasOf(['pla-0', 'pla-1', 'pla-2', 'pla-3']),
    place: (n) => `yard@${n}`, grows: true,
    kit: [
      { name: 'Monkey-bar gloves', at: 1, piece: { file: 'gloves', main: '#2f7ad8', trim: '#ffd23f', pattern: 'plain', covers: ['hands'] } },
      { name: 'Odd socks', at: 2, piece: { file: 'socks', main: '#ff6f5e', trim: '#ffd23f', pattern: 'stripes', covers: ['feet'] } },
      { name: 'Bobble hat', at: 3, piece: { file: 'beanie-pom', main: '#ffd23f', trim: '#2f7ad8', pattern: 'stripes' } },
    ],
    stages: stagesOf([
      ['A bare yard', 'One bar, a grey wall, and nobody has painted anything yet.', 'Where it starts: one thing to hang from, and time.'],
      ['First paint', 'The bar is yellow, there are bars to climb, and a ring on the ground to stand in.', 'Three skills held to the standard. Each one was a game first.'],
      ['Things to try', 'Rings hang from a high frame, there are boxes to jump from, and spots to step on.', 'Your Aura reaches Kindled. There is always one more thing to try.'],
      ['The whole playground', 'Every wall is painted, flags are out, and it is noon.', 'Your Aura reaches Luminous. You still call it playing.'],
    ]),
    voice: { morning: 'What shall we try?', done: 'That was fun', stop: 'One more go tomorrow?' },
    skin: SKETCH_SKINS.playground,
  },
  {
    id: 'stage', kind: 'sketch', name: 'The Stage', line: 'A floor, a light, and something of your own to show.', qualities: ['Expression', 'Style', 'Presence'],
    why: {
      idea: 'Training as expression: movement as something you make, and show.',
      says: ['I want to move in my own way.', 'I want to put skills together into something.', 'I want to be seen doing it.'],
      gives: 'A stage that is yours: light that follows you, and a floor that answers.',
      known: 'Freestyle and showing the body are part of street workout as its athletes describe it, and being seen is a common reason to start. The evidence is thin: a handful of interviews.',
    },
    universe: 'aura', variant: 'stage', finish: { skin: '#b88a6e', hair: '#1c1420', accent: '#ff6ad0' }, glow: '#ffc04a',
    tokens: { '--accent': '#ff6ad0', '--accent-ink': '#200418', ...type(SERIF, '400', 'none', '-0.01em') },
    auras: aurasOf(['sta-0', 'sta-1', 'sta-2', 'sta-3']),
    place: (n) => `spotlight@${n}`, grows: true,
    kit: [
      { name: 'Rehearsal warmers', at: 1, piece: { file: 'leg-warmers', main: '#2a1040', trim: '#ff6ad0', pattern: 'knit', covers: ['shins'] } },
      { name: 'Stage wrap', at: 2, piece: { file: 'shawl', main: '#7a2a9a', trim: '#ffd27a', pattern: 'plain', covers: ['shoulders'] } },
      { name: 'Show band', at: 3, piece: { file: 'ornament', main: '#ff6ad0', trim: '#ffd27a', pattern: 'knit' } },
    ],
    stages: stagesOf([
      ['A room to practise in', 'A mirror, a rail, one work lamp. Nobody is watching.', 'Where it starts: the work nobody sees.'],
      ['One lamp', 'The floor is black and shines, and a first lamp is on you.', 'Three skills held to the standard. Now there is something to light.'],
      ['The curtain', 'A curtain has closed over the mirror, and the light has colour.', 'Your Aura reaches Kindled. What you do is starting to be yours.'],
      ['Opening night', 'Lamps at the foot of the curtain, a gold cord over it, and every beam moving.', 'Your Aura reaches Luminous. This is the show.'],
    ]),
    voice: { morning: 'The floor is yours', done: 'Beautifully done', stop: 'Leave something for tomorrow?' },
    skin: SKETCH_SKINS.stage,
  },
  {
    id: 'atelier', kind: 'sketch', name: 'The Atelier', line: 'A figure that comes out of the stone.', qualities: ['Shape', 'Line', 'Care'],
    why: {
      idea: 'Training as sculpting: you want to see your body change, and to like what you see.',
      says: ['I want to look strong.', 'I want to see the change in the mirror.', 'I want to feel at home in my body.'],
      gives: 'A workshop in north light, and a figure in marble that is a little more finished every stage.',
      known: 'How the body looks is the most named reason of all for starting, and it fades with age. On its own it is the weakest reason for staying, and it goes with lower self-esteem: this universe would have to turn it into care, not judgement.',
    },
    universe: 'aura', variant: 'atelier', finish: { skin: '#c49a7a', hair: '#3a2e26', accent: '#e9dcc8' }, glow: '#ffc04a',
    tokens: { '--accent': '#e9dcc8', '--accent-ink': '#1c160e', ...type(SERIF, '400', 'none', '-0.012em') },
    auras: aurasOf(['ate-0', 'ate-1', 'ate-2', 'ate-3']),
    place: (n) => `studio@${n}`, grows: true,
    kit: [
      { name: 'Workshop cap', at: 1, piece: { file: 'beanie', main: '#b8aea2', trim: '#f2ece2', pattern: 'knit' } },
      { name: 'Linen shawl', at: 2, piece: { file: 'shawl', main: '#e2d6c4', trim: '#b8a890', pattern: 'plain', covers: ['shoulders'] } },
      { name: 'Studio warmers', at: 3, piece: { file: 'leg-warmers', main: '#f2ece2', trim: '#e2c07a', pattern: 'knit', covers: ['shins'] } },
    ],
    stages: stagesOf([
      ['The block', 'A block of stone in a bare room, and grey light in the window.', 'Where it starts: everything is still in the stone.'],
      ['Roughed out', 'The top of the block is gone. A head, shoulders and a raised arm stand out of it.', 'Three skills held to the standard. The first shape shows.'],
      ['Taking shape', 'The figure is free to the knee. Drawings are pinned up, and there are studies on a bench.', 'Your Aura reaches Kindled. You can see what the work is doing.'],
      ['The finished figure', 'It stands clear of the stone, and the room is full of light.', 'Your Aura reaches Luminous. Made by you, a day at a time.'],
    ]),
    voice: { morning: 'Back to the work', done: 'A little more shows', stop: 'Enough for today?' },
    skin: SKETCH_SKINS.atelier,
  },
  {
    id: 'daybreak', kind: 'sketch', name: 'The Daybreak', line: 'A morning that gets brighter.', qualities: ['Energy', 'Freshness', 'Lightness'],
    why: {
      idea: 'Training as charging up: you do it for how the rest of the day feels.',
      says: ['I want more energy.', 'I feel better all day when I have moved.', 'I want to feel light, not worn out.'],
      gives: 'A morning: cold air, first light, and a day that is still all ahead.',
      known: 'Feeling alive and full of energy is a reason that keeps people training, named more often with age.',
    },
    universe: 'aura', variant: 'daybreak', finish: { skin: '#c8956e', hair: '#3a2a1e', accent: '#ffb3a0' }, glow: '#ffc04a',
    tokens: { '--accent': '#ffb3a0', '--accent-ink': '#2a0e06', ...type(NARROW, '500', 'none', '0em') },
    auras: aurasOf(['day-0', 'day-1', 'day-2', 'day-3']),
    place: (n) => `roofgarden@${n}`, grows: true,
    kit: [
      { name: 'Cold-air mittens', at: 1, piece: { file: 'mittens', main: '#8fb0f0', trim: '#fff0dc', pattern: 'knit', covers: ['hands'] } },
      { name: 'Dawn scarf', at: 2, piece: { file: 'scarf', main: '#ffb3a0', trim: '#ffe6a8', pattern: 'stripes' } },
      { name: 'Sun band', at: 3, piece: { file: 'ornament', main: '#ffc078', trim: '#ffffff', pattern: 'knit' } },
    ],
    stages: stagesOf([
      ['Before dawn', 'A roof garden in the dark. One lantern, a few lamps in the town, and the stars still out.', 'Where it starts: up before the day is.'],
      ['First colour', 'The sky turns along the roofs, and there is dew on the boards.', 'Three skills held to the standard. The day has begun to show.'],
      ['Sunrise', 'The sun is over the roofs. Birds, smoke from the chimneys, and the first flowers open.', 'Your Aura reaches Kindled. You carry it into the rest of the day.'],
      ['Full morning', 'A clear sky, the garden in flower, and the whole day ahead.', 'Your Aura reaches Luminous. Every day starts like this now.'],
    ]),
    voice: { morning: 'Up with the light', done: 'Now the day can start', stop: 'Save some for the day?' },
    skin: SKETCH_SKINS.daybreak,
  },
  {
    id: 'rooftops', kind: 'sketch', name: 'The Rooftops', line: 'The whole city is your gym.', qualities: ['Freedom', 'Air', 'Independence'],
    why: {
      idea: 'Training as freedom: no gym, no fee, no timetable. A bar, the floor, and wherever you are.',
      says: ['I want to train wherever I am.', 'I do not want a gym or a timetable.', 'I want to need nothing but myself.'],
      gives: 'A city seen from above, and more of it yours every stage.',
      known: 'What street workout athletes name before anything else in interviews: outdoors, free, at their own pace. Under-measured, because the questionnaires were written for gyms.',
    },
    universe: 'aura', variant: 'rooftops', finish: { skin: '#b07e5e', hair: '#16161c', accent: '#5f8cff' }, glow: '#ffc04a',
    tokens: { '--accent': '#5f8cff', '--accent-ink': '#030a1e', ...type(NARROW, '700', 'uppercase', '0.04em') },
    auras: aurasOf(['roo-0', 'roo-1', 'roo-2', 'roo-3']),
    place: (n) => `skyline@${n}`, grows: true,
    kit: [
      { name: 'City beanie', at: 1, piece: { file: 'beanie', main: '#1c2c4a', trim: '#ff9a5a', pattern: 'knit' } },
      { name: 'Roof boots', at: 2, piece: { file: 'boots', main: '#2a2a34', trim: '#ff9a5a', pattern: 'plain', covers: ['ankles'] } },
      { name: 'Wind scarf', at: 3, piece: { file: 'scarf', main: '#ff9a5a', trim: '#1c2c4a', pattern: 'stripes' } },
    ],
    stages: stagesOf([
      ['One roof', 'A flat roof with a bar, before sunrise. The city is dark, and it is all across a gap.', 'Where it starts: a bar, the floor, and nobody to ask.'],
      ['The next roof', 'A plank lies across to the next roof, and a ladder goes up from it.', 'Three skills held to the standard. There is a way across now.'],
      ['Higher up', 'A water tower, washing on a line, more windows lit. The roofs are lived on.', 'Your Aura reaches Kindled. You train where you happen to be.'],
      ['The whole skyline', 'Bulbs strung from roof to roof, a way on to the roofs beyond, and the sun on the edge of the city.', 'Your Aura reaches Luminous. All of it is yours to cross.'],
    ]),
    voice: { morning: 'Anywhere will do', done: 'No gym needed', stop: 'Leave the rest of the city for tomorrow?' },
    skin: SKETCH_SKINS.rooftops,
  },
]

// ── The four that exist, told the same way ───────────────────────────────

const QUALITIES: Record<UniverseId, [string, string, string]> = {
  aura: ['Light', 'Precision', 'Calm'], power: ['Energy', 'Speed', 'Colour'], iron: ['Weight', 'Grit', 'Discipline'], winter: ['Season', 'Warmth', 'Play'],
}
/** Its own words, as the app says them today (`voice.ts`). */
const voiceOf = (v: UniverseId): LabUniverse['voice'] => ({ morning: say(v, 'home.greeting.morning'), done: say(v, 'workout.done'), stop: say(v, 'workout.quit.title') })
const THEME_OF: Record<UniverseId, ThemeId> = { aura: 'dark', power: 'power', iron: 'iron', winter: 'winter' }
/** What each of the four was made around. Written after the fact, from what they are: none was built from a `why`. */
const WHY_TODAY: Record<UniverseId, LabWhy> = {
  aura: {
    idea: 'Training as a craft: precise, calm, and measured honestly.',
    says: ['I want to get better at this, properly.', 'I care about clean technique.', 'I want to know where I really stand.'],
    gives: 'Light that grows with what you have shown, and with nothing else.',
    known: 'Getting better at something for its own sake is the kind of reason with the best evidence for staying with training for years.',
  },
  power: {
    idea: 'Training as power: energy you can watch rising.',
    says: ['I want to feel powerful.', 'I like to see a level go up.', 'I want training to feel like the stories I grew up with.'],
    gives: 'A form that changes each time you get stronger.',
    known: 'Strength is a reason everyone gives, at every age. A level that goes up is a goal to hold on to, the second most named way people keep going.',
  },
  iron: {
    idea: 'Training as hard work: weight, grit, and no decoration.',
    says: ['I want to be strong, plainly.', 'I like a hard session.', 'I want discipline I can count on.'],
    gives: 'A pit, iron, and a body that shows the work.',
    known: 'Challenge is a steady reason for staying. Discipline shows up in the research as habit: the way people keep going, more than the reason they came.',
  },
  winter: {
    idea: 'Training as a season: something to enjoy, and to share, while it lasts.',
    says: ['I want it to be fun.', 'I like a reason to come back this month.', 'I like dressing my character up.'],
    gives: 'A warm room in the snow, and things to wear.',
    known: 'Enjoyment is the reason with the strongest evidence for staying, at every age.',
  },
}

/** Four of a universe's own Auras, from its first to its last: the steps it already has. */
function today(universe: UniverseId): LabUniverse {
  const u = UNIVERSES[universe], theme = THEME_OF[universe]
  const last = u.list.length - 1
  const forms = [0, Math.round(last / 3), Math.round((2 * last) / 3), last].map((i) => u.list[i])
  const scene = DEFAULT_SCENE[stageKeyOf(universe, THEMES[theme].variant)]
  return {
    id: universe, kind: 'today', season: universe === 'winter', name: universe === 'winter' ? 'Winter Wonderland' : u.name, line: u.character, qualities: QUALITIES[universe],
    why: WHY_TODAY[universe],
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

// ── Reasons no universe is made around yet ───────────────────────────────

/**
 * An idea for a universe: a reason for training, what someone says who has it, and what its world could be. Words
 * and two colours, nothing built. They are here so the owner can see the reasons side by side and choose one to
 * sketch; `near` names a universe that already answers part of it.
 */
export interface LabIdea extends LabWhy {
  id: string
  name: string
  line: string
  qualities: [string, string, string]
  /** What its place could be, and how it would change over four stages. */
  world: string
  colours: [string, string]
  near?: string
}

export const IDEAS: LabIdea[] = [
  {
    id: 'evergreen', name: 'The Evergreen', line: 'A tree that is green in every season.', qualities: ['Years', 'Ease', 'Independence'],
    idea: 'Training for the long run: to still be doing this, and everything else, in thirty years.',
    says: ['I want to stay able to do things myself.', 'I want to get up off the floor at eighty.', 'I am not in a hurry.'],
    gives: 'One tree through the seasons, and it is never bare.',
    world: 'A young tree on a hill in spring. Each stage is a season on, the tree is larger, and at the last it stands green in the snow.',
    known: 'Staying independent matters more with every decade, and for older people company and enjoyment do more than warnings about health. For calisthenics itself only sellers have written about it.',
    colours: ['#7fb86a', '#e8e2d0'], near: 'grounded',
  },
]

/** Every universe and idea by id: a `near` is looked up here. */
export const nameOf = (id: string): string => labById[id]?.name ?? IDEAS.find((i) => i.id === id)?.name ?? id

