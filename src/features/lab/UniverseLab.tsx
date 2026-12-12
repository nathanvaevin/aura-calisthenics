import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Dumbbell, Lightbulb, Milestone, Mountain, Network, PersonStanding, RotateCcw, Shirt, Sparkles, type LucideIcon } from 'lucide-react'
import type { DisciplineId } from '@/domain/types'
import { DISCIPLINES, disciplineById, exerciseById } from '@/domain/catalog'
import { worldOf, worldState } from '@/domain/world'
import { useIsAdmin, useMe } from '@/data/hooks'
import { useStore } from '@/data/store'
import { stageTheme } from '@/theme/cast'
import { isUnlocked, personalOf, unlockText, type CharacterId } from '@/theme/personal'
import { THEMES } from '@/theme/themes'
import { useStanding } from '@/theme/useTheme'
import { SkillSheet } from '@/features/tree/SkillSheet'
import { Stage3D } from '@/ui/Stage3D'
import { Sheet, useWide } from '@/ui/primitives'
import { lockScroll } from '@/ui/scrollLock'
import { notch } from '@/lib/sound'
import type { DemoHandle } from '@/visual/Demo'
import type { PerformerSpec } from '@/visual/player'
import { isCurrentRevision } from '@/visual/revisions'
import { sceneById, scenesOn, stageKeyOf } from '@/visual/scenes'
import { cx } from '@/lib/format'
import { IDEAS, LAB, SKETCHES, STAGES, labById, nameOf, type LabUniverse, type LabWhy } from './universes'

const World3D = lazy(() => import('@/visual/world/World3D'))

type Tab = 'journey' | 'aura' | 'place' | 'wear' | 'skills' | 'about'
/** How much of a kit is on: what the stage has earned, nothing, or all of it. */
type Dress = 'earned' | 'bare' | 'all'
/** How strongly the Aura stands at each stage: it grows with the athlete, in every universe. */
const LEVELS = [0.3, 0.4, 0.5, 0.62]
/** The movement shown when the character trains in its place, if the owner has approved one of these; else the first he has. */
const TRAINS = ['freestanding-hs', 'l-sit', 'pull-up', 'squat']

/**
 * The universe lab: the owner's alone (the third brief of the Master Pack, 2026-12-08). Thirteen universes sketched far
 * enough to be judged, and the four that exist beside them: a character in its place, its Aura, what it wears, the
 * skill tree as that universe's world, its words. A journey of four stages shows how a universe changes as an
 * athlete progresses, and its parts can be taken from different universes to see how they combine.
 *
 * Every universe says why it is there (the Why button: the reason for training it is made around), and the reasons
 * no universe is made around yet are listed beside them as ideas, in words only (the owner's request, 2026-12-12).
 *
 * It previews. Nothing chosen here is saved, nothing here is with athletes, and nothing here is read by scoring:
 * the rule for reaching a stage is one the scoring already answers, the same in every universe.
 *
 * Made the way the Character Studio is: the character has the screen, and what there is to choose lies over it in
 * one dock.
 */
export default function UniverseLab() {
  const admin = useIsAdmin()
  const me = useMe()
  const navigate = useNavigate()
  const standing = useStanding()
  const demos = useStore((s) => s.demos)
  const wide = useWide()
  useEffect(() => lockScroll(), [])

  const [id, setId] = useState(LAB[0].id)
  const [stage, setStage] = useState(0)
  /** Parts taken from another sketch than the one being looked at. */
  const [mix, setMix] = useState<{ aura?: string; place?: string; wear?: string }>({})
  /** An Aura looked at out of turn, and a place of a universe that has several. */
  const [auraAt, setAuraAt] = useState<number | null>(null)
  const [scene, setScene] = useState<string | null>(null)
  const [dress, setDress] = useState<Dress>('earned')
  const [training, setTraining] = useState(false)
  const [character, setCharacter] = useState<CharacterId>(personalOf(me?.athlete).character ?? 'male')
  const [tab, setTab] = useState<Tab>('journey')
  const [open, setOpen] = useState(true)
  /** The stage just reached, while its moment is on screen. */
  const [moment, setMoment] = useState<number | null>(null)
  const [discipline, setDiscipline] = useState<DisciplineId>('handstand')
  const [sheet, setSheet] = useState<string | null>(null)
  /** The reason behind the universe being looked at; and the ideas nothing is built for, with the one that is open. */
  const [why, setWhy] = useState(false)
  const [ideas, setIdeas] = useState(false)
  const [idea, setIdea] = useState<string | null>(null)
  const handle = useRef<DemoHandle | null>(null)

  const u = labById[id]
  const sketch = u.kind === 'sketch'
  const from = (part: 'aura' | 'place' | 'wear'): LabUniverse => (sketch && mix[part] ? labById[mix[part]!] : u)
  const aura = from('aura').auras[auraAt ?? stage]
  const places = sketch ? [] : scenesOn(stageKeyOf(u.universe, u.variant))
  const placeId = sketch ? from('place').place(stage) : scene ?? u.place(stage)
  const kit = from('wear').kit
  const worn = kit.filter((k) => dress === 'all' || (dress === 'earned' && k.at <= stage))
  /** The stage the owner's own results have reached, by the same rules. */
  const reached = u.stages.reduce((at, s, i) => (isUnlocked(s.rule, standing) ? i : at), 0)

  // Only what the owner has approved moves: a published demonstration of this character.
  const move = useMemo(() => {
    const mine = demos.filter((d) => d.kind === 'animation' && d.status === 'published' && d.slot === character && d.animation && isCurrentRevision(d.animation.motion, d.animation.revision))
    return (TRAINS.map((m) => mine.find((d) => d.animation!.motion === m)).find(Boolean) ?? mine[0])
  }, [demos, character])
  const doing = training && move?.animation ? move.animation : null
  /** Looking at what is worn, the Aura is put down so the cloth can be seen. */
  const bare = tab === 'wear' && open && moment === null

  const hero: PerformerSpec = useMemo(() => ({
    character, motion: doing?.motion ?? null, revision: doing?.revision, muscles: doing ? 'exercise' : null, glow: u.glow,
    aura: { theme: aura.id, mode: doing ? 'living' : bare ? 'off' : 'full', level: doing || bare ? undefined : LEVELS[auraAt ?? stage] },
    style: { universe: u.universe, variant: u.variant, scene: placeId, skin: u.finish.skin, hair: u.finish.hair, accent: u.finish.accent, wear: worn.length ? worn.map((k) => k.piece) : undefined },
  }), [character, doing, bare, u, aura.id, auraAt, stage, placeId, worn.map((k) => k.name).join()]) // eslint-disable-line react-hooks/exhaustive-deps

  const world = worldOf(discipline)
  const state = useMemo(() => worldState(world, me.statuses, me.athlete.goals), [world, me.statuses, me.athlete.goals])

  // How much of the stage the top and the dock cover: the character is kept in what is left.
  const top = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null)
  const [cover, setCover] = useState({ top: 110, bottom: 300 })
  useLayoutEffect(() => {
    const measure = () => setCover((was) => {
      const next = { top: top.current?.offsetHeight ?? 0, bottom: dock.current?.offsetHeight ?? 0 }
      return next.top === was.top && next.bottom === was.bottom ? was : next
    })
    measure()
    const watch = new ResizeObserver(measure)
    if (top.current) watch.observe(top.current)
    if (dock.current) watch.observe(dock.current)
    return () => watch.disconnect()
  }, [admin])
  // A moment stays a few seconds, or until the screen is touched.
  useEffect(() => {
    if (moment === null) return
    const t = window.setTimeout(() => setMoment(null), 5200)
    return () => window.clearTimeout(t)
  }, [moment])

  if (!admin) return <Navigate to="/" replace />

  const pick = (act: () => void) => { notch(); act() }
  const choose = (next: string) => pick(() => { setId(next); setMix({}); setAuraAt(null); setScene(null); setMoment(null); if (!labById[next].kit.length && tab === 'wear') setTab('journey') })
  const goTo = (n: number, celebrate = false) => {
    setStage(n); setAuraAt(null)
    if (celebrate) { setMoment(n); window.setTimeout(() => handle.current?.charge(), 420) }
  }
  const go = (next: Tab) => {
    if (next === tab && !wide) return setOpen(!open)
    setTab(next); setOpen(true)
  }

  const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
    { id: 'journey', label: 'Journey', icon: Milestone },
    { id: 'aura', label: 'Aura', icon: Sparkles },
    { id: 'place', label: 'Place', icon: Mountain },
    ...(u.kit.length || sketch ? [{ id: 'wear' as const, label: 'Wear', icon: Shirt }] : []),
    { id: 'skills', label: 'Skills', icon: Network },
    { id: 'about', label: 'Voice', icon: BookOpen },
  ]
  const at = tabs.some((t) => t.id === tab) ? tab : 'journey'
  const inWorld = at === 'skills'
  const over = stageTheme(u.theme ?? 'dark')
  const st = u.stages[stage]
  const placeNow = sceneById(placeId)

  const card = 'pressable relative shrink-0 snap-start overflow-hidden rounded-[18px] border text-left transition-colors lg:shrink'
  const idle = 'border-line bg-surface/70 hover:border-line-strong', chosen = 'border-transparent bg-surface-2'
  const ring = (k: string) => <motion.span layoutId={`lab-pick-${k}`} className="pointer-events-none absolute inset-0 rounded-[18px] border-[1.5px] border-ink" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
  const chip = (active: boolean) => cx('pressable relative flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium', active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface/60 text-ink-2 hover:border-line-strong')
  /** Taking one part from another universe: this is how they combine. */
  const fromRow = (part: 'aura' | 'place' | 'wear') => sketch && (
    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 lg:flex-wrap lg:px-5" role="radiogroup" aria-label="Taken from" data-from={part}>
      <span className="shrink-0 font-mono text-[10px] tracking-[0.1em] text-ink-3 uppercase">From</span>
      {SKETCHES.map((s) => {
        const on = (mix[part] ?? id) === s.id
        return <button key={s.id} role="radio" aria-checked={on} data-from-universe={s.id} onClick={() => pick(() => { setMix({ ...mix, [part]: s.id === id ? undefined : s.id }); if (part === 'aura') setAuraAt(null) })} className={chip(on)}><span className="h-2 w-2 rounded-full" style={{ background: s.tokens['--accent'] }} />{s.name.replace('The ', '')}</button>
      })}
    </div>
  )

  const head: Record<Tab, { title: string; line: string }> = {
    journey: { title: st.name, line: st.moment },
    aura: { title: aura.name, line: aura.line },
    place: { title: placeNow?.name ?? 'The plain stage', line: sketch ? `${placeNow?.line ?? ''} Now at stage ${stage + 1} of ${STAGES}.` : `${placeNow?.line ?? ''} It stays as it is, whatever you reach.` },
    wear: { title: worn.length ? worn.map((k) => k.name).join(', ') : 'Nothing on', line: sketch ? 'Winter’s shapes in this universe’s colours: stand-ins that show where its own kit would sit, and how it is earned.' : 'What Winter Wonderland starts with. The rest is chosen in the Character Studio.' },
    skills: { title: `${disciplineById[discipline].name}, ${u.name}`, line: sketch ? 'The same skills, standards and prerequisites as everywhere. Only the sky and the stone change.' : 'The world as it is drawn today. The same skills in every universe.' },
    about: { title: u.name, line: u.line },
  }

  const choices: Record<Tab, ReactNode> = {
    journey: u.stages.map((s, i) => {
      const on = stage === i
      return (
        <button key={i} aria-pressed={on} data-stage={i} onClick={() => pick(() => goTo(i))} className={cx(card, 'flex h-[92px] w-[128px] flex-col justify-between p-3 lg:w-auto', on ? chosen : idle)}>
          <span className="flex items-center justify-between">
            <span className={cx('num flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-semibold', i <= stage ? 'bg-accent text-accent-ink' : 'border border-line-strong text-ink-3')}>{i + 1}</span>
            {reached === i && <span className="font-mono text-[9px] tracking-[0.12em] text-ink-3 uppercase" title="Where your own results stand, by the same rule">You</span>}
          </span>
          <span className="display line-clamp-2 text-[15px] leading-[1.1]">{s.name}</span>
          {on && ring('stage')}
        </button>
      )
    }),
    aura: from('aura').auras.map((a, i) => {
      const on = (auraAt ?? stage) === i
      return (
        <button key={a.id} aria-pressed={on} data-aura={a.id} onClick={() => pick(() => setAuraAt(i === stage ? null : i))} className={cx(card, 'flex h-[104px] w-[104px] flex-col items-start justify-between p-3 lg:w-auto', on ? chosen : idle)}>
          <span className="flex w-full items-start justify-between">
            <span className="h-7 w-7 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff 0%, ${a.colour} 38%, transparent 78%)`, boxShadow: `0 0 18px ${a.colour}` }} />
            <span className="num text-[10.5px] text-ink-3">{i + 1}</span>
          </span>
          <span className="display line-clamp-2 text-[15.5px] leading-[1.08]">{a.name}</span>
          {on && ring('aura')}
        </button>
      )
    }),
    place: sketch
      ? SKETCHES.map((s) => {
        const p = sceneById(s.place(stage)), on = (mix.place ?? id) === s.id
        return (
          <button key={s.id} aria-pressed={on} data-place={s.id} onClick={() => pick(() => setMix({ ...mix, place: s.id === id ? undefined : s.id }))} className={cx(card, 'flex h-[92px] w-[128px] flex-col justify-end p-2.5 lg:w-auto', on ? 'border-transparent' : 'border-line hover:border-line-strong')} style={{ background: `linear-gradient(160deg, ${p?.swatch[0]} 8%, ${p?.swatch[1]} 72%)` }}>
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            {on && <Check size={14} className="absolute top-2.5 right-2.5 text-white" />}
            <span className="relative text-[12.5px] leading-tight font-medium text-white">{p?.name}</span>
            <span className="relative mt-0.5 font-mono text-[9px] tracking-[0.12em] text-white/70 uppercase">{s.name.replace('The ', '')}</span>
            {on && ring('place')}
          </button>
        )
      })
      : places.map((p) => {
        const on = placeId === p.id
        return (
          <button key={p.id} aria-pressed={on} data-place={p.id} onClick={() => pick(() => setScene(p.id))} className={cx(card, 'flex h-[92px] w-[128px] flex-col justify-end p-2.5 lg:w-auto', on ? 'border-transparent' : 'border-line hover:border-line-strong')} style={{ background: `linear-gradient(160deg, ${p.swatch[0]} 8%, ${p.swatch[1]} 72%)` }}>
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            {on && <Check size={14} className="absolute top-2.5 right-2.5 text-white" />}
            <span className="relative text-[12.5px] leading-tight font-medium text-white">{p.name}</span>
            {on && ring('place')}
          </button>
        )
      }),
    wear: ([['earned', 'As earned', `${kit.filter((k) => k.at <= stage).length} of ${kit.length} at this stage`], ['bare', 'Nothing', 'The character as it is'], ['all', 'The whole kit', kit.map((k) => k.name).join(', ')]] as const).map(([v, name, line]) => {
      const on = dress === v
      return (
        <button key={v} aria-pressed={on} data-dress={v} onClick={() => pick(() => setDress(v))} className={cx(card, 'flex h-[84px] w-[150px] flex-col justify-between p-3 lg:w-auto', on ? chosen : idle)}>
          <span className="flex items-center justify-between"><span className="text-[13px] font-medium">{name}</span>{on && <Check size={14} />}</span>
          <span className="line-clamp-2 text-[11.5px] leading-snug text-ink-2">{line}</span>
          {on && ring('dress')}
        </button>
      )
    }),
    skills: DISCIPLINES.map((d) => {
      const on = discipline === d.id
      return (
        <button key={d.id} aria-pressed={on} data-discipline={d.id} onClick={() => pick(() => setDiscipline(d.id))} className={cx(card, 'flex h-[56px] w-[124px] items-center gap-2 px-3 lg:w-auto', on ? chosen : idle)}>
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--d-${d.id})` }} />
          <span className="line-clamp-2 text-[12.5px] leading-tight font-medium">{d.name}</span>
          {on && ring('discipline')}
        </button>
      )
    }),
    about: ([['Morning', u.voice.morning], ['Session done', u.voice.done], ['Stopping early', u.voice.stop]] as const).map(([when, line]) => (
      <div key={when} className={cx(card, 'flex h-[104px] w-[168px] flex-col justify-between p-3 lg:w-auto', idle)} data-voice={when}>
        <span className="font-mono text-[9.5px] tracking-[0.12em] text-ink-3 uppercase">{when}</span>
        <span className="display line-clamp-3 text-[17px] leading-[1.12]">{line}</span>
      </div>
    )),
  }

  const extra: Partial<Record<Tab, ReactNode>> = {
    // What it takes to get here: the real rule, and this universe's way of saying it.
    journey: (
      <div className="flex items-start gap-2.5 px-4 lg:px-5" data-rule>
        <span className="mt-px shrink-0 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-ink-2 uppercase">{unlockText(st.rule)}</span>
        <span className="min-w-0 flex-1 text-[12px] leading-snug text-ink-2">{st.telling}</span>
      </div>
    ),
    aura: fromRow('aura'),
    wear: fromRow('wear'),
    about: (
      <div className="flex flex-wrap items-center gap-1.5 px-4 lg:px-5">
        {u.qualities.map((q) => <span key={q} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2">{q}</span>)}
        <span className="mx-1 h-4 w-px bg-line" />
        {(['male', 'female'] as const).map((c) => <button key={c} aria-pressed={character === c} data-character={c} onClick={() => pick(() => setCharacter(c))} className={chip(character === c)}>{c === 'male' ? 'Male' : 'Female'}</button>)}
      </div>
    ),
  }
  /** What is real here and what is a sketch, in one line where the universe is described. */
  const standingOf = sketch
    ? 'A sketch, for you alone. Its place, Auras, colours and words are built; its kit and its skill world are stand-ins.'
    : u.season ? 'A season, complete. It is with athletes from the next time you publish.' : 'With athletes today.'

  const round = 'pressable pointer-events-auto flex h-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 text-white backdrop-blur-md'
  return (
    <div data-universe-lab={id} data-theme={over} data-scheme={THEMES[over].scheme} style={u.tokens as CSSProperties} className="fixed inset-0 z-20 overflow-hidden bg-(--stage) text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_440px]">
      <div className="absolute inset-0 lg:relative lg:inset-auto" data-lab-frame>
        {inWorld ? (
          <Suspense fallback={null}>
            <World3D key={`${id}-${discipline}-${character}`} discipline={discipline} state={state} statuses={me.statuses} hero={{ ...hero, motion: null, muscles: null }} glow={aura.colour} skin={u.skin} onOpen={setSheet} />
          </Suspense>
        ) : (
          <Stage3D
            cast={[hero]} fill safe={{ top: cover.top, bottom: wide ? 0 : cover.bottom }} controls="spin" activate={doing ? undefined : 'large'} margin={doing ? 1.1 : 1.2}
            progress={sketch ? stage : 0} handle={handle} label={`${u.name}: ${aura.name}`}
            onTap={wide ? () => setMoment(null) : () => { if (moment !== null) setMoment(null); else setOpen((was) => !was) }}
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
        <div ref={top} className="safe-top pointer-events-none absolute inset-x-0 top-0 text-white">
          <div className="flex items-center gap-3 px-4 pt-3 lg:px-6 lg:pt-5">
            <button aria-label="Back" onClick={() => navigate(-1)} className={cx(round, 'w-10')}><ArrowLeft size={17} /></button>
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{sketch ? 'A sketch' : u.season ? 'A season' : 'With athletes'} · universe lab</div>
              <motion.div key={id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="display truncate text-[24px] leading-tight lg:text-[30px]" data-lab-name>{u.name}</motion.div>
            </div>
            <button onClick={() => pick(() => setWhy(true))} data-why className={cx(round, 'px-3.5 text-[12px] font-medium')} title="Why this universe is there">Why</button>
            {!inWorld && move && (
              <button onClick={() => pick(() => setTraining(!training))} aria-pressed={training} data-train className={cx(round, 'gap-1.5 px-3 text-[12px] font-medium')} title={training ? 'Stand at ease' : `Train here: ${exerciseById[move.exerciseId]?.name ?? ''}`}>
                {training ? <PersonStanding size={15} /> : <Dumbbell size={15} />}{training ? 'Stand' : 'Train'}
              </button>
            )}
          </div>
          {/* Which universe: those being sketched, then the four there are, then the ideas nothing is built for. */}
          <div className="no-scrollbar pointer-events-auto mt-2.5 flex items-center gap-1.5 overflow-x-auto px-4 pb-2 lg:flex-wrap lg:px-6" role="tablist" aria-label="Universe" data-universes>
            {LAB.map((x, i) => (
              <span key={x.id} className="flex shrink-0 items-center gap-1.5">
                {i === SKETCHES.length && <span className="mx-1 font-mono text-[9.5px] tracking-[0.14em] text-white/55 uppercase">Today</span>}
                <button role="tab" aria-selected={id === x.id} data-universe={x.id} onClick={() => choose(x.id)} className={cx('pressable rounded-full border px-3 py-1.5 text-[12px] font-medium backdrop-blur-md', id === x.id ? 'border-white bg-white text-black' : 'border-white/20 bg-black/35 text-white/85')}>{x.name.replace('The ', '')}</button>
              </span>
            ))}
            <button onClick={() => pick(() => setIdeas(true))} data-ideas className="pressable ml-1 flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-white/35 bg-black/35 px-3 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur-md"><Lightbulb size={13} />{IDEAS.length} more {IDEAS.length === 1 ? 'idea' : 'ideas'}</button>
          </div>
        </div>

        {/* Reaching a stage: what changed, said once, over the place it changed in. */}
        <AnimatePresence>
          {moment !== null && !inWorld && (
            <motion.div key={`${id}-${moment}`} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="pointer-events-none absolute inset-x-4 mx-auto flex max-w-[420px] flex-col items-center gap-1.5 rounded-[18px] border border-white/15 bg-black/50 px-3 py-2.5 text-white backdrop-blur-xl" style={{ top: cover.top + 4 }} data-moment={moment}>
              <div className="font-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: 'var(--accent)' }}>Stage {moment + 1} of {STAGES} reached · {u.stages[moment].name}</div>
              <div className="flex flex-wrap justify-center gap-1.5 text-[11px]">
                <span className="rounded-full bg-white/12 px-2.5 py-1"><Sparkles size={11} className="mr-1 inline" />{from('aura').auras[moment].name}</span>
                {kit.filter((k) => k.at === moment).map((k) => <span key={k.name} className="rounded-full bg-white/12 px-2.5 py-1"><Shirt size={11} className="mr-1 inline" />{k.name}</span>)}
                {from('place').grows && <span className="rounded-full bg-white/12 px-2.5 py-1"><Mountain size={11} className="mr-1 inline" />The place has changed</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div ref={dock} data-dock data-open={open || wide} className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-[26px] border-t border-line bg-(--bg)/72 text-ink shadow-[0_-18px_50px_-18px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150 lg:relative lg:inset-auto lg:h-full lg:overflow-y-auto lg:rounded-none lg:border-t-0 lg:border-l lg:bg-(--bg) lg:shadow-none lg:backdrop-blur-none">
        <nav className="safe-bottom order-last grid border-t border-line/70 lg:order-first lg:border-t-0 lg:border-b lg:px-3 lg:pt-4 lg:pb-2" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist" aria-label="What to look at">
          {tabs.map(({ id: t, label, icon: Icon }) => {
            const active = at === t && (open || wide)
            return (
              <button key={t} role="tab" aria-selected={active} data-lab-tab={t} onClick={() => go(t)} className="group relative flex h-[58px] flex-col items-center justify-center gap-1">
                {active && <motion.span layoutId="lab-tab" className="absolute inset-x-1 inset-y-1.5 rounded-2xl bg-surface-2" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}
                <Icon size={19} strokeWidth={active ? 2.1 : 1.7} className={cx('relative transition-colors', active ? 'text-(--accent)' : 'text-ink-3 group-hover:text-ink-2')} />
                <span className={cx('relative text-[10.5px] font-medium tracking-wide transition-colors', active ? 'text-ink' : 'text-ink-3 group-hover:text-ink-2')}>{label}</span>
              </button>
            )
          })}
        </nav>

        {(open || wide) && (
          <motion.div key={`${id}-${at}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-3 pt-1 pb-3.5 lg:gap-4 lg:pt-5" data-lab-panel={at}>
            <button aria-label="Hide the choices" onClick={() => setOpen(false)} className="mx-auto -mb-1.5 flex h-6 w-16 items-center justify-center text-ink-3 lg:hidden"><ChevronDown size={18} /></button>
            <div className="min-h-[58px] px-4 lg:min-h-0 lg:px-5">
              <motion.h2 key={head[at].title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="display truncate text-[22px] leading-tight lg:text-[28px]" data-lab-title>{head[at].title}</motion.h2>
              <p className={cx('mt-0.5 text-[12px] leading-snug text-ink-2 lg:line-clamp-none lg:text-[13px] lg:leading-relaxed', at === 'about' ? 'line-clamp-4' : 'line-clamp-2')}>{head[at].line}{at === 'about' && <span className="text-ink-3"> {standingOf}</span>}</p>
            </div>
            {extra[at]}
            <div className={cx("no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 lg:grid lg:overflow-visible lg:px-5", at === "journey" || at === "aura" ? "lg:grid-cols-4" : "lg:grid-cols-3")} data-lab-choices={at}>
              {choices[at]}
            </div>
            {/* The one thing to do: go on to the next stage, and see what it brings. */}
            {at === 'journey' && (
              <div className="px-4 lg:px-5">
                {stage < STAGES - 1
                  ? <button onClick={() => pick(() => goTo(stage + 1, true))} className="btn btn-primary w-full" data-next-stage>Reach stage {stage + 2} <ArrowRight size={16} /></button>
                  : <button onClick={() => pick(() => goTo(0))} className="btn btn-outline w-full" data-restart><RotateCcw size={15} /> Back to the beginning</button>}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <SkillSheet skillId={sheet} onClose={() => setSheet(null)} onOpenSkill={setSheet} />

      <Sheet open={why} onClose={() => setWhy(false)} eyebrow={`Why · ${sketch ? 'a sketch' : u.season ? 'a season' : 'with athletes'}`} title={u.name}>
        <div data-why-sheet={id}>
          <Reason why={u.why} />
          <div className="mt-5 flex flex-wrap gap-1.5">{u.qualities.map((q) => <span key={q} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2">{q}</span>)}</div>
        </div>
      </Sheet>

      <Sheet open={ideas} onClose={() => setIdeas(false)} eyebrow="Words only · nothing built" title={`${IDEAS.length} more ${IDEAS.length === 1 ? 'idea' : 'ideas'}`}>
        <p className="text-[13px] leading-relaxed text-ink-2">{IDEAS.length === 1 ? 'A reason for training that no universe is made around yet. Touch it to read it; tell me if it should be sketched.' : 'Reasons for training that no universe is made around yet. Touch one to read it; tell me which to sketch.'}</p>
        <div className="mt-4 flex flex-col gap-2" data-idea-list>
          {IDEAS.map((x) => {
            const on = idea === x.id
            return (
              <div key={x.id} className={cx('overflow-hidden rounded-[18px] border', on ? 'border-line-strong bg-surface-2' : 'border-line bg-surface/70')} data-idea={x.id}>
                <button aria-expanded={on} onClick={() => pick(() => setIdea(on ? null : x.id))} className="pressable flex w-full items-center gap-3 p-3 text-left">
                  <span className="h-11 w-11 shrink-0 rounded-[14px]" style={{ background: `linear-gradient(150deg, ${x.colours[0]} 10%, ${x.colours[1]} 78%)` }} />
                  <span className="min-w-0 flex-1">
                    <span className="display block truncate text-[19px] leading-tight">{x.name}</span>
                    <span className="block truncate text-[12px] text-ink-2">{x.line}</span>
                  </span>
                  <ChevronDown size={17} className={cx('shrink-0 text-ink-3 transition-transform', on && 'rotate-180')} />
                </button>
                {on && (
                  <div className="px-3.5 pb-4">
                    <Reason why={x} />
                    <Part label="Its world could be">{x.world}</Part>
                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                      {x.qualities.map((q) => <span key={q} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2">{q}</span>)}
                      {x.near && <span className="ml-1 text-[11.5px] text-ink-3">Nearest today: {nameOf(x.near)}</span>}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Sheet>
    </div>
  )
}

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <div className="font-mono text-[10px] tracking-[0.12em] text-ink-3 uppercase">{label}</div>
      <div className="mt-1 text-[13.5px] leading-relaxed text-ink-2">{children}</div>
    </div>
  )
}

/** The reason a universe is made around: the idea, how someone might say it, what the universe gives back, what is known. */
function Reason({ why }: { why: LabWhy }) {
  return (
    <div>
      <p className="display text-[20px] leading-[1.22] text-ink" data-why-idea>{why.idea}</p>
      <Part label="Someone who chooses it might say">
        <ul className="flex flex-col gap-1">{why.says.map((line) => <li key={line} className="text-ink">“{line}”</li>)}</ul>
      </Part>
      <Part label="What it gives back">{why.gives}</Part>
      <Part label="What is known">{why.known}</Part>
    </div>
  )
}

