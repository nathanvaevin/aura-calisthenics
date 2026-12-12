/**
 * What is known about why people train: the research the universes' reasons were read from (looked up 2026-12-12;
 * VISUALS.md §17). Kept in the app for the owner alone (`Known.tsx`, `/lab/known`), so it is at hand when a universe
 * or a research question is judged. Plain data.
 *
 * It is a reading of published work, with its limits said beside it. It is not the owner's own research: what his
 * athletes answer (`src/features/research/`) is kept apart from this and is what will test it.
 */
export interface KnownSource { label: string; url: string }
export interface KnownSection {
  id: string
  title: string
  /** The finding in one line: what a fold shows closed. */
  short: string
  points: string[]
  sources: KnownSource[]
}

export const LOOKED_UP = '2026-12-12'

export const KNOWN: KnownSection[] = [
  {
    id: 'stay', title: 'What keeps people training', short: 'Enjoyment, getting better, and company. Looks start many and keep few.',
    points: [
      'A review of 66 studies: reasons that are one’s own predict staying. Valuing the benefit gets people started; enjoying it keeps them for years.',
      'Enjoyment, competence and social reasons go with staying. Appearance does not.',
      'Goals about growth and health go with well-being; students who exercised for looks had lower self-esteem and more anxiety, in both sexes.',
      'On exercise forums (1,850 comments, 2025): what keeps people going is habit 30%, goals 14%, an activity they enjoy 12%, company 10%.',
      'Discipline shows up as habit: a way of staying, not a reason for coming. Guilt and other people’s expectations start people and do not keep them.',
    ],
    sources: [
      { label: 'Teixeira and others 2012, review of 66 studies', url: 'https://pubmed.ncbi.nlm.nih.gov/22726453/' },
      { label: 'Sebire and others 2009, goal content (n = 410)', url: 'https://pubmed.ncbi.nlm.nih.gov/19454771/' },
      { label: 'Appearance motives and self-esteem in students', url: 'https://rucore.libraries.rutgers.edu/rutgers-lib/68202/' },
      { label: 'Forum analysis 2025 (JMIR), as reported', url: 'https://www.psypost.org/ai-reveals-why-people-really-exercise-and-how-they-stay-motivated/' },
    ],
  },
  {
    id: 'sex', title: 'Men and women', short: 'Only rivalry differs consistently. On everything else the groups overlap heavily.',
    points: [
      'Students in the United States (n = 2,199): men higher on challenge, competition and strength; women on weight and appearance.',
      'Regular exercisers in Malaysia (n = 1,360): men higher on competition, mastery and enjoyment; women on appearance, physical and psychological condition. The gap is large only for competition.',
      'Gym members in Norway (n = 333): the reverse on looks. Men rated appearance higher; women rated fitness and enjoyment higher.',
      'So “women train for looks” is not settled: it depends on country and setting. Men’s higher wish to compete is the one steady finding.',
      'What keeps women in strength training (20 studies, 402 women): seeing progress, confidence, feeling stronger, and the people. What stops them: being judged.',
      'What gets men started, in interviews: the company of other men; and programmes work when the head is given as much weight as the body.',
    ],
    sources: [
      { label: 'Egli and others 2011 (United States students)', url: 'https://digitalcommons.georgiasouthern.edu/commhealth-facpubs/71' },
      { label: 'Molanorouzi and others 2015 (Malaysia)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4314738/' },
      { label: 'Larsen and others 2021 (Norway)', url: 'https://pubmed.ncbi.nlm.nih.gov/34437374/' },
      { label: 'Women and strength training, meta-synthesis', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9072266/' },
      { label: 'Men, camaraderie and activity', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9990339' },
    ],
  },
  {
    id: 'age', title: 'Age', short: 'Mastery and rivalry in the young; calm and health from midlife; company again after forty.',
    points: [
      'Adults of 20 to 40 score higher on mastery, company, competition and enjoyment; adults of 41 to 64 on psychological condition.',
      'Appearance falls with age in both sexes. The social reason dips, then rises again from the forties.',
      'Across a lifetime: other people in young adulthood, body and mind in midlife, health after it, fitness throughout.',
      'For older adults, company and enjoyment do more than messages about long-term health.',
    ],
    sources: [
      { label: 'Molanorouzi and others 2015', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4314738/' },
      { label: 'Larsen and others 2021', url: 'https://pubmed.ncbi.nlm.nih.gov/34437374/' },
      { label: 'Motives across the lifespan (ages 13 to 84)', url: 'https://umimpact.umt.edu/en/publications/exercise-engagement-is-differentially-motivated-by-age-dependent-/' },
      { label: 'Older adults: review', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6444855' },
    ],
  },
  {
    id: 'calisthenics', title: 'Calisthenics itself', short: 'Hardly studied. Its athletes name freedom, play, expression and focus.',
    points: [
      'Street workout in Spain (216 athletes, 93% men, 18 to 36): enjoyment, competence and fitness come first. Most began through someone they knew or through social media.',
      'Interviews in France (five people, exploratory): freedom (outdoors, free, at their own pace), fun and freestyle over competition, help from others in the park, and the body shown.',
      'A gymnastics festival for all ages: company and learning skills lead, more so for women.',
      'On forums that include bodyweight training: looks 24%, health 19%, mental health 17% as the first reason.',
      'Coaches write of play, of a hard skill taking all one’s attention, of handstands as calm, of feeling like a child again. These are accounts, not studies.',
      'Nothing was found on women in calisthenics, on people over forty in it, or on handstands.',
    ],
    sources: [
      { label: 'Taipe-Nasimba and others 2019 (street workout, Spain)', url: 'https://archives.rpd-online.com/article/view/v28-n2-taipe-peris-canton.html' },
      { label: 'Smith and Riffaud 2021 (street workout, France)', url: 'https://managementsport.edu.umontpellier.fr/en/2021/09/07/le-street-workout-une-pratique-sportive-de-musculation-au-potentiel-touristique-urbain/' },
      { label: 'World Gymnaestrada case study', url: 'https://doaj.org/article/ff417d62b3b647d18baa38f060084687' },
      { label: 'Play as the point of practice (a coach)', url: 'https://breakingmuscle.com/fitness/find-joy-in-your-practice' },
    ],
  },
  {
    id: 'flow', title: 'Flow and calm', short: 'Calm is what people stay for. That flow makes people stay is not shown.',
    points: [
      'Flow needs a challenge that matches the skill, a clear goal and an answer at once: what a skill held against a clock gives.',
      'It goes with reasons that are one’s own; the one study that looked for a link with staying found no strong one.',
      'Yoga (516 people): most start for the body and stay for the mind. In Germany (1,702 people): prevention 38% and the spiritual 26% are why they keep it up.',
      'Calm and a clear head are the third most named reason on exercise forums, and stronger from midlife.',
    ],
    sources: [
      { label: 'Jackson and Csikszentmihalyi: flow in sport', url: 'https://www2.worc.ac.uk/gjseper/documents/Flow_states_and_performance_in_elite_athletes_6_16-28.pdf' },
      { label: 'Flow and adherence (thesis)', url: 'https://research.library.mun.ca/9574' },
      { label: 'Park and others 2016 (yoga), as reported', url: 'https://today.uconn.edu/2015/01/from-resolution-to-ritual-why-people-start-and-stick-with-yoga' },
      { label: 'Cramer and others 2019 (yoga, Germany)', url: 'https://opus.lib.uts.edu.au/handle/10453/137025' },
    ],
  },
  {
    id: 'barriers', title: 'What gets in the way', short: 'Time first. For many women: being judged, and safety outdoors.',
    points: [
      'Women in England: 28% worry about their safety and 22% about harassment when exercising; fear of being judged is the heart of it.',
      'About 25,000 people: 74% of women name time. Men guessed that body insecurity holds women back (58%) far more often than women said so (36%).',
      'For a product that sends people to train outside, this matters: a world can feel safe, and a real park may not.',
    ],
    sources: [
      { label: 'Sport England: gender', url: 'https://sportengland.org/research-and-data/research/gender' },
      { label: 'ASICS 2024 study', url: 'https://corp.asics.com/en/press/article/2024-02-27' },
    ],
  },
  {
    id: 'tools', title: 'How reasons are measured', short: 'Four questionnaires. Written for gyms: freedom, play and expression are hardly asked.',
    points: [
      'EMI-2: fourteen motives, from stress and enjoyment to appearance, strength and nimbleness.',
      'PALMS: eight (mastery, enjoyment, psychological condition, physical condition, appearance, others’ expectations, affiliation, competition).',
      'MPAM-R: five (interest and enjoyment, competence, appearance, fitness, social).',
      'BREQ measures something else: how much a reason is one’s own, from “I am made to” to “I love it”.',
      'What calisthenics athletes name and these lists miss: training anywhere and for nothing, skill for its own sake, play, expression, absorbed attention.',
    ],
    sources: [
      { label: 'EMI-2', url: 'https://www.carepatron.com/files/exercise-motivation-inventory-2.pdf' },
      { label: 'PALMS (Molanorouzi and others 2014)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4168060' },
      { label: 'MPAM-R', url: 'https://selfdeterminationtheory.org/motives-for-physical-activity-measure-revised/' },
      { label: 'BREQ', url: 'https://selfdeterminationtheory.org/the-behavioural-regulation-in-exercise-questionnaire/' },
    ],
  },
]

/** How far to trust it. */
export const LIMITS: string[] = [
  'A reading of published work by an assistant, in one afternoon. Three papers were read as abstracts or summaries only, and the discussion forums themselves could not be opened.',
  'Most studies ask students or gym members, in a few countries. Differences between groups are averages: the people in them overlap heavily.',
  'The standardised differences quoted for Malaysia were worked out from the paper’s table; its authors did not report them.',
  'Calisthenics is thinly studied, and almost only in young men.',
  'So every reason behind a universe is a hypothesis. Your own research with athletes is what tests it.',
]
