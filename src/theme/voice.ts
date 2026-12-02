/**
 * How each theme speaks.
 *
 * One table: a key, and a line for each voice. Aura Dark and Aura Light
 * share the Aura voice; Winter Wonderland has its own, the Aura voice with a little of the season in it. The facts in a sentence (numbers, names, what was
 * measured) are passed in and never differ between voices; only the manner
 * does. Official assessments always speak in the Aura voice.
 *
 * Kept short on purpose. A voice that comments on everything stops being
 * heard: the lines here sit at the moments that carry feeling (arriving,
 * finishing, unlocking, an empty page), and everything else stays plain.
 */
import type { VoiceId } from './themes'

type Line = string | readonly string[]

const COPY = {
  // Home
  'home.greeting.morning': { aura: 'Good morning', power: 'Rise', iron: 'Morning. Work.', winter: 'Frosty morning' },
  'home.greeting.afternoon': { aura: 'Good afternoon', power: 'Ready', iron: 'Afternoon. Work.', winter: 'Good afternoon' },
  'home.greeting.evening': { aura: 'Good evening', power: 'One more round', iron: 'Evening. Work.', winter: 'Cosy evening' },
  'home.greeting.night': { aura: 'Late session', power: 'Late power-up', iron: 'Late. Still work.', winter: 'Silent night' },
  'home.line': {
    aura: ['Discover what your body is truly capable of.', 'Your next level starts here.', 'Strength you can see, one benchmark at a time.'],
    power: ['Your next transformation begins with the work you put in today.', 'Unlock your next form.', 'Every rep charges what comes next.'],
    iron: ['Strength is earned.', 'Discover the limits of your strength.', 'Earn every level.'],
    winter: ['The cold is where it shows.', 'Fresh snow. The first tracks are yours.', 'Warm up well. Then make it snow.'],
  },
  'home.toNext': { aura: '{n} to {label}', power: '{n} to {label}. Keep charging.', iron: '{n} short of {label}.', winter: '{n} to {label}. Keep the fire going.' },

  // The unlock moment
  'celebrate.eyebrow': { aura: 'Skill unlocked · {band}', power: 'New technique · {band}', iron: 'Earned · {band}', winter: 'Skill unwrapped · {band}' },
  'celebrate.line': {
    aura: 'Your body just showed you something new.',
    power: 'You are not the athlete you were yesterday.',
    iron: 'Nobody gave you this.',
    winter: 'An early present, and you earned it yourself.',
  },
  'celebrate.continue': { aura: 'Continue', power: 'Keep rising', iron: 'Back to work', winter: 'Continue' },

  // A new form
  'form.unlocked.eyebrow': { aura: 'A new Aura is yours', power: 'New form unlocked', iron: 'A new state. Earned.', winter: 'A new winter Aura is yours' },
  'form.unlocked.line': {
    aura: 'It is in your Studio whenever you want to wear it.',
    power: 'Your power has changed shape. Wear it.',
    iron: 'It was not there last month. You put it there.',
    winter: 'It is in your Studio, like a present under the tree.',
  },
  'form.wear': { aura: 'Wear it now', power: 'Transform', iron: 'Take it', winter: 'Unwrap it' },
  'form.next': { aura: 'Next Aura: {name}', power: 'Next form: {name}', iron: 'Next state: {name}', winter: 'Next Aura: {name}' },

  // Workout
  'workout.done': { aura: 'Session complete', power: 'Session cleared', iron: 'Work done', winter: 'Session complete' },
  'workout.done.line': {
    aura: 'What you did today is on record. That is how the picture gets sharper.',
    power: 'Power banked. The next form is a little closer.',
    iron: 'Done. It counts because you did it properly.',
    winter: 'On the nice list today. It is on record.',
  },

  // Closing a workout that is still running. What is lost is said plainly beside it, the same in every voice.
  'workout.quit.title': { aura: 'End this workout?', power: 'Is that all you’ve got?', iron: 'Are you quitting your workout?!', winter: 'Ho ho ho! Do you wish to be put on the naughty list?' },
  'workout.quit.line': {
    aura: 'You can stop here. What counts is that you come back.',
    power: 'Your power was still rising.',
    iron: 'Nobody is making you. That is the point.',
    winter: 'Santa sees every skipped set.',
  },
  'workout.quit.stay': { aura: 'Keep going', power: 'Power back up', iron: 'Back to work', winter: 'Stay on the nice list' },
  'workout.quit.leave': { aura: 'End workout', power: 'End it here', iron: 'I quit', winter: 'Naughty list it is' },

  // The end of an assessment. One line of celebration; what to do next is said plainly, the same in every voice.
  'assess.done.title': { aura: 'Congratulations!', power: 'Assessment cleared!', iron: 'Done.', winter: 'Congratulations!' },
  'assess.done.line': { aura: 'Your assessment is complete.', power: 'Your starting power is on record.', iron: 'Now you know where you stand.', winter: 'Your assessment is complete. Hot chocolate earned.' },

  // The introduction on the profile: one sentence for each thing it lights up.
  'tour.start.title': { aura: 'Start here', power: 'Start here', iron: 'Start here', winter: 'Start here' },
  'tour.start.line': { aura: 'Discover what you can do with Aura.', power: 'See what you can do here.', iron: 'One minute to see how this works.', winter: 'Discover what you can do with Aura.' },
  'tour.personalize': { aura: 'Make Aura yours here: your theme and your character.', power: 'Your look and your form are set here.', iron: 'Your theme and your character. Set them here.', winter: 'Make Aura yours here: your theme and your character.' },
  'tour.aura': { aura: 'Your Aura: everything you can do, as one number.', power: 'Your power, as one number. It rises with every result.', iron: 'Your Aura. One number. Earned.', winter: 'Your Aura: everything you can do, as one number.' },
  'tour.ratings': { aura: 'Your level in each of the six areas. Tap one to see why.', power: 'Six areas, six levels to raise. Tap one to see why.', iron: 'Where you stand in each of the six areas. Tap one to see why.', winter: 'Your level in each of the six areas. Tap one to see why.' },
  'tour.skills': { aura: 'Every skill, from the first at the bottom to the hardest at the top.', power: 'Every skill you can unlock. Start at the bottom, climb to the top.', iron: 'Every skill. Bottom to top. Each one earned.', winter: 'Every skill, from the first at the bottom to the hardest at the top.' },
  'tour.train': { aura: 'Your courses and sessions are here.', power: 'Your sessions. This is where you level up.', iron: 'Your sessions. The work is here.', winter: 'Your courses and sessions are here.' },
  'tour.library': { aura: 'Every exercise, shown and explained.', power: 'Every move, shown in motion.', iron: 'Every exercise, shown properly.', winter: 'Every exercise, shown and explained.' },
  'tour.end.title': { aura: 'That is all you need.', power: 'You are set.', iron: 'That is it.', winter: 'That is all you need.' },
  'tour.end.go': { aura: 'Start first training', power: 'Start first training', iron: 'Start first training', winter: 'Start first training' },

  // Empty pages
  'empty.logs.title': { aura: 'Nothing logged yet', power: 'No sessions cleared yet', iron: 'Nothing on record', winter: 'Nothing logged yet' },
  'empty.course.title': { aura: 'No course yet', power: 'No course yet', iron: 'No course yet', winter: 'No course yet' },
  'empty.records': {
    aura: 'No benchmarks on record yet. Log one from any exercise in the library.',
    power: 'No benchmarks yet. Put your first one on record and the charge begins.',
    iron: 'No benchmarks. Until you measure it, it is only an opinion.',
    winter: 'No benchmarks on record yet. Fresh snow: log one from any exercise in the library.',
  },

  // Personalization
  'personal.cta.sub': {
    aura: 'Choose your theme, your character and your Aura.',
    power: 'Choose your universe, your fighter and your form.',
    iron: 'Choose how it looks. The rest you earn.',
    winter: 'Choose your theme, your character and your Aura.',
  },
  'personal.ready': {
    aura: 'Your Aura identity is ready. You can personalise more at any time.',
    power: 'Your identity is set. Now power it up.',
    iron: 'Identity set. Everything else is work.',
    winter: 'Your Aura identity is ready. You can personalise more at any time.',
  },
  'personal.core': {
    aura: 'Theme and character chosen. A little more about you is optional.',
    power: 'Universe and fighter chosen. Tell us more whenever you like.',
    iron: 'Look chosen. The rest is optional.',
    winter: 'Theme and character chosen. A little more about you is optional.',
  },
  'personal.start': {
    aura: 'Make Aura yours: a theme, a character, an Aura of your own.',
    power: 'Pick your universe and step into it.',
    iron: 'Set it up once. Then train.',
    winter: 'Make Aura yours: a theme, a character, an Aura of your own.',
  },

  // Profile
  'profile.dna.empty': {
    aura: 'Your shape appears as you put benchmarks on record.',
    power: 'Your power map fills in with every benchmark you record.',
    iron: 'No shape yet. Measure something.',
    winter: 'Your shape appears as you put benchmarks on record. No two are alike.',
  },
} as const satisfies Record<string, Record<VoiceId, Line>>

export type VoiceKey = keyof typeof COPY

/** The days since the epoch: a line with alternatives changes once a day, not on every render. */
const today = () => Math.floor(Date.now() / 86_400_000)

/** A line in a voice, with `{name}` placeholders filled in. */
export function say(voice: VoiceId, key: VoiceKey, vars?: Record<string, string | number>): string {
  const line: Line = COPY[key][voice]
  let text = typeof line === 'string' ? line : line[today() % line.length]
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v))
  return text
}

export const VOICE_KEYS = Object.keys(COPY) as VoiceKey[]
export const linesOf = (key: VoiceKey, voice: VoiceId): readonly string[] => {
  const line: Line = COPY[key][voice]
  return typeof line === 'string' ? [line] : line
}
