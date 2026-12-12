import { createContext, lazy, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Mountain, Network, Share2 } from 'lucide-react'
import { worldOf, worldState } from '@/domain/world'
import { useCloud } from '@/data/cloud'
import { stageTheme } from '@/theme/cast'
import { THEMES } from '@/theme/themes'
import { Stage3D } from '@/ui/Stage3D'
import { cx } from '@/lib/format'
import type { DemoHandle } from '@/visual/Demo'
import type { PerformerSpec } from '@/visual/player'
import { sceneById } from '@/visual/scenes'
import type { LabUniverse } from '@/features/lab/universes'
import { begin, flush, forget, keep, resume, send, withdraw, type Sent, type Session } from './session'
import { CONSENT, FEELINGS, MINUTES, WORLDS, answered, pathOf, rankingOf, shuffled, stillOf, worldById, type Answer, type Step } from './study'

const World3D = lazy(() => import('@/visual/world/World3D'))

type Character = 'male' | 'female'
/** Which of the two characters shows the worlds: the one in every still. */
const Who = createContext<Character>('female')
/** How strongly the Aura stands at each stage, as in the lab. */
const LEVELS = [0.3, 0.4, 0.5, 0.62]
const STAGES = 4
/** A pause longer than this is not time spent answering. */
const LONGEST = 180

/** A character in a world: the place and body of one universe, the Aura of another (or the same), at a stage. */
function heroOf(place: LabUniverse, aura: LabUniverse, stage: number, character: Character): PerformerSpec {
  const worn = place.kit.filter((k) => k.at <= stage).map((k) => k.piece)
  return {
    character, motion: null, muscles: null, glow: place.glow,
    aura: { theme: aura.auras[stage].id, mode: 'full', level: LEVELS[stage] },
    style: { universe: place.universe, variant: place.variant, scene: place.place(stage), skin: place.finish.skin, hair: place.finish.hair, accent: place.finish.accent, wear: worn.length ? worn : undefined },
  }
}

const can3d = (): boolean => {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

/**
 * The Why Behind Movement: the research experience (the owner's fourth brief, 2026-12-12). Opened by a link, with
 * or without an account, outside the app's own screens. One question at a time; the open questions about why
 * someone trains come first, then the universes being sketched are looked at, gone into, ranked and combined.
 *
 * Shown the standard way for everyone (Aura Dark), like an assessment. What is answered is kept on the device and
 * sent as it goes (`session.ts`); nothing of it touches the athlete's own record.
 */
export default function Why() {
  const [params] = useSearchParams()
  // On a developer's machine: one world with nothing over it, for the stills to be taken from (`npm run research:stills`).
  const shot = import.meta.env.DEV ? params.get('still') : null
  if (shot === 'list') return <pre data-world-ids>{JSON.stringify(WORLDS.map((w) => w.id))}</pre>
  return shot && worldById[shot] ? <Shot world={worldById[shot]} character={params.get('c') === 'male' ? 'male' : 'female'} /> : <Experience />
}

function Shot({ world, character }: { world: LabUniverse; character: Character }) {
  const hero = useMemo(() => heroOf(world, world, STAGES - 1, character), [world, character])
  const over = stageTheme('dark')
  return (
    <div data-theme={over} data-scheme={THEMES[over].scheme} className="fixed inset-0 bg-(--stage)" data-shot={world.id}>
      <Stage3D cast={[hero]} fill controls="none" margin={1.45} progress={STAGES - 1} label={world.name} />
    </div>
  )
}

function Experience() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const test = params.has('test')
  const [session, setSession] = useState<Session>(() => (test ? null : resume()) ?? begin(test ? 'test' : params.get('g')?.slice(0, 40) || undefined))
  const path = useMemo(() => pathOf(session.picked), [session.picked])
  /** -1 is the welcome; `path.length` is the end. */
  const [at, setAt] = useState(() => (!session.consent ? -1 : session.status === 'completed' ? pathOf(session.picked).length : Math.min(session.step, pathOf(session.picked).length - 1)))
  const [sent, setSent] = useState<Sent | 'sending' | null>(null)
  const [gone, setGone] = useState(false)
  const entered = useRef(Date.now())
  const live = useMemo(can3d, [])
  const account = useCloud((s) => (s.user && !s.user.guest ? s.user : null))

  // The session as it stands this instant: an answer and the move that follows it may come in the same breath.
  const now = useRef(session)
  now.current = session
  const change = (patch: Partial<Session>): Session => {
    const next = { ...now.current, ...patch }
    now.current = next
    setSession(next); keep(next)
    return next
  }
  const answer = (id: string, a: Answer) => change({ answers: { ...now.current.answers, [id]: { ...now.current.answers[id], ...a } } })

  /** Hand it in, or try again to. */
  const handIn = async (s: Session) => {
    setSent('sending')
    const r = await flush(s)
    now.current = r.session
    setSession(r.session)
    setSent(r.sent)
  }
  // A session that was finished and never reached the server is sent when the link is opened again.
  useEffect(() => {
    if (session.status === 'completed' && !session.sent) void handIn(session)
    else if (session.status === 'completed') setSent('sent')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const move = (to: number, patch: Partial<Session> = {}) => {
    const spent = Math.min((Date.now() - entered.current) / 1000, LONGEST)
    entered.current = Date.now()
    const was = now.current
    const steps = pathOf(patch.picked ?? was.picked)
    const done = to >= steps.length
    const next = change({ ...patch, seconds: was.seconds + spent, step: Math.max(was.step, Math.min(to, steps.length)), ...(done ? { status: 'completed' as const } : {}) })
    setAt(Math.min(to, steps.length))
    if (done) void handIn(next)
    else if (to > at) void send(next)
  }

  const begun = () => move(0, { consent: true, consentAt: new Date().toISOString() })
  const again = () => { const s = begin(session.source); now.current = s; setSession(s); keep(s); setSent(null); setGone(false); setAt(-1) }
  const takeBack = async () => {
    await withdraw(session)
    forget(); setGone(true)
  }

  const step: Step | undefined = at >= 0 && at < path.length ? path[at] : undefined
  const staged = step?.kind === 'explore' || step?.kind === 'blend'

  return (
    <Who value={(session.answers.guide?.choice as Character) ?? 'female'}>
    <div data-why={at < 0 ? 'welcome' : step ? step.id : 'done'} data-sent={sent ?? ''} className="fixed inset-0 z-30 flex flex-col overflow-hidden bg-bg text-ink">
      {at >= 0 && step && !staged && (
        <header className="safe-top flex shrink-0 items-center gap-3 px-4 pt-3 pb-2">
          <button aria-label="Back" onClick={() => move(at - 1)} className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink-2"><ArrowLeft size={17} /></button>
          <Progress value={(at + 1) / (path.length + 1)} />
        </header>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={at < 0 ? 'welcome' : step ? step.id : 'done'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="flex min-h-0 flex-1 flex-col">
          {at < 0 && <Welcome onStart={begun} test={test} />}
          {step && (step.kind === 'text' || step.kind === 'one' || step.kind === 'many') && (
            <Ask step={step} value={session.answers[step.id]} onChange={(a) => answer(step.id, a)} onNext={(a) => move(at + 1, a ? { answers: { ...now.current.answers, [step.id]: a } } : {})} />
          )}
          {step?.kind === 'guide' && <Guide step={step} value={session.answers.guide?.choice} onPick={(c) => move(at + 1, { answers: { ...now.current.answers, guide: { choice: c } } })} />}
          {step?.kind === 'pick' && (
            <Pick step={step} picked={session.picked} seed={session.id} onShown={(ids) => { if (session.answers.order?.choices?.join() !== ids.join()) answer('order', { choices: ids }) }} onChange={(picked) => change({ picked, tapped: session.tapped.filter((id) => picked.includes(id)), blend: null })}
              onNext={() => move(at + 1)} onNone={() => move(at + 1, { picked: [], tapped: [], blend: null })} />
          )}
          {step?.kind === 'explore' && (
            <Explore step={step} session={session} live={live} progress={(at + 1) / (path.length + 1)} character={(session.answers.guide?.choice as Character) ?? 'male'}
              onFeel={(id, a) => answer(`feel.${id}`, a)} onBack={() => move(at - 1)} onNext={() => move(at + 1)} onSeen={(what) => { if (session.answers.seen?.choice !== what) answer('seen', { choice: what }) }} />
          )}
          {step?.kind === 'rank' && <Rank step={step} session={session} onChange={(tapped) => change({ tapped })} onNext={() => move(at + 1)} />}
          {step?.kind === 'blend' && (
            <Blend step={step} session={session} live={live} progress={(at + 1) / (path.length + 1)} character={(session.answers.guide?.choice as Character) ?? 'male'}
              onChange={(blend) => change({ blend })} onBack={() => move(at - 1)} onNext={(blend) => move(at + 1, { blend })} />
          )}
          {step?.kind === 'reject' && (
            <Reject step={step} rejected={session.rejected} note={session.answers.reject?.text ?? ''} onChange={(rejected) => change({ rejected })} onNote={(text) => answer('reject', { text })} onNext={() => move(at + 1)} />
          )}
          {step?.kind === 'contact' && (
            <Contact step={step} account={!!account} onDone={(c) => move(at + 1, c ? { invited: true, pending: c } : { invited: false, pending: undefined })} />
          )}
          {at >= path.length && (
            <Done session={session} sent={sent} gone={gone} onRetry={() => handIn(session)} onAgain={again} onTakeBack={takeBack} onOpen={() => navigate('/')} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
    </Who>
  )
}

function Progress({ value, light }: { value: number; light?: boolean }) {
  return (
    <div className={cx('h-[3px] min-w-0 flex-1 overflow-hidden rounded-full', light ? 'bg-white/20' : 'bg-line')} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="How far you are">
      <motion.div className={cx('h-full rounded-full', light ? 'bg-white' : 'bg-accent')} animate={{ width: `${Math.round(value * 100)}%` }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  )
}

/** A question's page: the question, what answers it, and one button. */
function Page({ step, children, foot }: { step: { ask: string; hint?: string }; children: ReactNode; foot: ReactNode }) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6">
        <div className="mx-auto w-full max-w-[520px]">
          <h1 className="display text-[30px] leading-[1.12] lg:text-[36px]" data-ask>{step.ask}</h1>
          {step.hint && <p className="mt-2 text-[14px] leading-snug text-ink-2">{step.hint}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
      <div className="safe-bottom shrink-0 border-t border-line/60 bg-bg px-5 pt-3 pb-3"><div className="mx-auto w-full max-w-[520px]">{foot}</div></div>
    </>
  )
}

const choice = (on: boolean) => cx('pressable flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left text-[15px] transition-colors', on ? 'border-ink bg-surface-2 text-ink' : 'border-line bg-surface/70 text-ink hover:border-line-strong')

function Welcome({ onStart, test }: { onStart: () => void; test: boolean }) {
  // The worlds pass behind the words, one after another: what this is about is seen before it is read.
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setN((was) => (was + 1) % WORLDS.length), 3200)
    return () => window.clearInterval(t)
  }, [])
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <AnimatePresence>
          <motion.img key={WORLDS[n].id} src={stillOf(WORLDS[n].id, n % 2 ? 'male' : 'female')} alt="" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 0.55, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4 }} className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/70 to-bg" />
      </div>
      <div className="safe-top relative flex min-h-0 flex-1 flex-col justify-end px-6 pb-6">
        <div className="mx-auto w-full max-w-[520px]">
          <div className="font-mono text-[10.5px] tracking-[0.18em] text-ink-2 uppercase">Aurathletics{test ? ' · a test run' : ''}</div>
          <h1 className="display mt-3 text-[46px] leading-[1.02] lg:text-[60px]">The Why Behind Movement</h1>
          <p className="mt-4 text-[16px] leading-snug text-ink-2">Tell us why you train. Then step into the worlds we are sketching, and say which ones pull you in.</p>
          <div className="mt-5 flex flex-wrap gap-1.5 text-[12px] text-ink-2">
            {[MINUTES, 'No account, no name', 'Stop whenever you like'].map((x) => <span key={x} className="rounded-full border border-line bg-bg/40 px-2.5 py-1 backdrop-blur-sm">{x}</span>)}
          </div>
        </div>
      </div>
      <div className="safe-bottom relative shrink-0 px-6 pb-5">
        <div className="mx-auto w-full max-w-[520px]">
          <button onClick={onStart} className="btn btn-primary w-full" data-start>I agree. Start <ArrowRight size={16} /></button>
          <p className="mt-3 text-[11.5px] leading-snug text-ink-3" data-consent>{CONSENT} <a href={`${import.meta.env.BASE_URL}privacy.html#research`} target="_blank" rel="noreferrer" className="underline">Privacy</a></p>
        </div>
      </div>
    </div>
  )
}

function Ask({ step, value, onChange, onNext }: { step: Extract<Step, { kind: 'text' | 'one' | 'many' }>; value: Answer | undefined; onChange: (a: Answer) => void; onNext: (a?: Answer) => void }) {
  const has = answered(step, value, { picked: [], ranking: [] })
  const next = <button onClick={() => onNext()} className={cx('btn w-full', has ? 'btn-primary' : 'btn-outline')} data-next>{has ? 'Next' : 'Skip'} <ArrowRight size={16} /></button>
  if (step.kind === 'text') {
    return (
      <Page step={step} foot={next}>
        <textarea className="field text-[16px]" rows={4} maxLength={800} placeholder={step.placeholder} value={value?.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} data-text aria-label={step.ask} />
      </Page>
    )
  }
  if (step.kind === 'one') {
    return (
      <Page step={step} foot={next}>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label={step.ask}>
          {step.options.map((o) => {
            const on = value?.choice === o.id
            // One touch answers it and moves on.
            return <button key={o.id} role="radio" aria-checked={on} data-option={o.id} onClick={() => onNext({ choice: o.id })} className={choice(on)}>{o.label}{on && <Check size={16} />}</button>
          })}
        </div>
      </Page>
    )
  }
  const chosen = value?.choices ?? []
  const full = !!step.max && chosen.length >= step.max
  const toggle = (id: string) => onChange({ choices: chosen.includes(id) ? chosen.filter((x) => x !== id) : full ? chosen : [...chosen, id] })
  return (
    <Page step={step} foot={next}>
      <div className="flex flex-col gap-2" role="group" aria-label={step.ask}>
        {step.options.map((o) => {
          const on = chosen.includes(o.id)
          return <button key={o.id} aria-pressed={on} data-option={o.id} onClick={() => toggle(o.id)} className={cx(choice(on), !on && full && 'opacity-45')}>{o.label}{on && <Check size={16} />}</button>
        })}
        {step.other && <input className="field mt-1 text-[16px]" maxLength={200} placeholder={step.other} value={value?.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} data-other aria-label={step.other} />}
      </div>
    </Page>
  )
}

function Guide({ step, value, onPick }: { step: Step; value: string | undefined; onPick: (c: Character) => void }) {
  return (
    <Page step={step} foot={null}>
      <div className="grid grid-cols-2 gap-3">
        {(['female', 'male'] as const).map((c) => (
          <button key={c} onClick={() => onPick(c)} aria-pressed={value === c} aria-label={c === 'male' ? 'The male character' : 'The female character'} data-guide={c} className={cx('pressable relative aspect-[3/4] overflow-hidden rounded-[20px] border bg-surface', value === c ? 'border-ink' : 'border-line')}>
            <img src={`${import.meta.env.BASE_URL}themes/aura-${c}.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </Page>
  )
}

/** A world's still, or its two colours where there is none yet. */
function Still({ world, className }: { world: LabUniverse; className?: string }) {
  const swatch = sceneById(world.place(STAGES - 1))?.swatch
  const who = useContext(Who)
  return (
    <span className={cx('absolute inset-0', className)} style={{ background: swatch ? `linear-gradient(160deg, ${swatch[0]} 8%, ${swatch[1]} 72%)` : undefined }}>
      <img src={stillOf(world.id, who)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
    </span>
  )
}

function Pick({ step, picked, seed, onShown, onChange, onNext, onNone }: { step: Extract<Step, { kind: 'pick' }>; picked: string[]; seed: string; onShown: (ids: string[]) => void; onChange: (picked: string[]) => void; onNext: () => void; onNone: () => void }) {
  const full = picked.length >= step.max
  // In an order of this participant's own, which is kept with the answers: what stood first can be told from what was liked.
  const worlds = useMemo(() => shuffled(seed), [seed])
  useEffect(() => { onShown(worlds.map((w) => w.id)) }, [worlds]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Page step={step} foot={(
      <div className="flex flex-col items-center gap-2">
        <button disabled={!picked.length} onClick={onNext} className="btn btn-primary w-full" data-next>{picked.length ? `Step inside ${picked.length === 1 ? 'it' : `these ${picked.length}`}` : 'Tap a world'} <ArrowRight size={16} /></button>
        {!picked.length && <button onClick={onNone} className="py-1 text-[13px] text-ink-3 underline" data-none>None of these</button>}
      </div>
    )}>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3" role="group" aria-label={step.ask} data-worlds>
        {worlds.map((w) => {
          const order = picked.indexOf(w.id), on = order >= 0
          return (
            <button key={w.id} aria-pressed={on} data-world={w.id} onClick={() => onChange(on ? picked.filter((id) => id !== w.id) : full ? picked : [...picked, w.id])} className={cx('pressable relative aspect-[3/4] overflow-hidden rounded-[18px] border text-left transition-opacity', on ? 'border-white' : 'border-line', !on && full && 'opacity-40')}>
              <Still world={w} />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              {on && <span className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-black"><Check size={15} /></span>}
              <span className="absolute inset-x-0 bottom-0 p-3 text-white">
                <span className="display block text-[19px] leading-tight">{w.name}</span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-white/75">{w.line}</span>
              </span>
            </button>
          )
        })}
      </div>
    </Page>
  )
}

/** A world with the screen to itself, and what there is to say about it in a dock over it. */
function Staged({ world, hero, stage, live, skills, progress, onBack, top, children, handle }: {
  world: LabUniverse; hero: PerformerSpec; stage: number; live: boolean; skills?: boolean; progress: number; onBack: () => void; top: ReactNode; children: ReactNode; handle?: React.Ref<DemoHandle>
}) {
  const over = stageTheme('dark')
  const head = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null)
  const [cover, setCover] = useState({ top: 96, bottom: 300 })
  useLayoutEffect(() => {
    const measure = () => setCover((was) => {
      const next = { top: head.current?.offsetHeight ?? 0, bottom: dock.current?.offsetHeight ?? 0 }
      return next.top === was.top && next.bottom === was.bottom ? was : next
    })
    measure()
    const watch = new ResizeObserver(measure)
    if (head.current) watch.observe(head.current)
    if (dock.current) watch.observe(dock.current)
    return () => watch.disconnect()
  }, [])
  const state = useMemo(() => worldState(worldOf('handstand'), {}, []), [])
  return (
    <div data-theme={over} data-scheme={THEMES[over].scheme} style={world.tokens as CSSProperties} className="relative min-h-0 flex-1 overflow-hidden bg-(--stage) text-ink" data-staged={world.id} data-stage-at={stage}>
      <div className="absolute inset-0">
        {!live ? <Still world={world} />
          : skills ? <Suspense fallback={null}><World3D key={world.id} discipline="handstand" state={state} statuses={{}} hero={{ ...hero, motion: null, muscles: null }} glow={world.auras[stage].colour} skin={world.skin} onOpen={() => undefined} /></Suspense>
            : <Stage3D cast={[hero]} fill safe={cover} controls="spin" activate="large" margin={1.2} progress={stage} handle={handle} label={world.name} />}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />
      <div ref={head} className="safe-top pointer-events-none absolute inset-x-0 top-0 text-white">
        <div className="flex items-center gap-3 px-4 pt-3">
          <button aria-label="Back" onClick={onBack} className="pressable pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md"><ArrowLeft size={17} /></button>
          <Progress value={progress} light />
        </div>
        <div className="px-4 pt-2.5 pb-2">{top}</div>
      </div>
      <div ref={dock} className="safe-bottom absolute inset-x-0 bottom-0 mx-auto flex max-w-[560px] flex-col gap-3 rounded-t-[26px] border-t border-line bg-(--bg)/72 px-4 pt-4 pb-3 text-ink shadow-[0_-18px_50px_-18px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150 lg:mb-5 lg:rounded-[26px] lg:border" data-dock>
        {children}
      </div>
    </div>
  )
}

function Explore({ step, session, live, progress, character, onFeel, onBack, onNext, onSeen }: {
  step: Step; session: Session; live: boolean; progress: number; character: Character
  onFeel: (id: string, a: Answer) => void; onBack: () => void; onNext: () => void; onSeen: (what: string) => void
}) {
  const worlds = session.picked.map((id) => worldById[id]).filter(Boolean)
  // Where someone left off: the first world they have not yet said anything about.
  const [n, setN] = useState(() => Math.max(0, Math.min(worlds.length - 1, worlds.findIndex((w) => !session.answers[`feel.${w.id}`]?.choice))))
  const [stage, setStage] = useState(0)
  const [auto, setAuto] = useState(true)
  const [skills, setSkills] = useState(false)
  const handle = useRef<DemoHandle | null>(null)
  const world = worlds[n]
  const felt = session.answers[`feel.${world.id}`]
  useEffect(() => { onSeen(live ? '3d' : 'stills') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // It grows by itself the first time it is seen: a stage every few seconds, until it is whole or it is touched.
  useEffect(() => { setStage(0); setAuto(true); setSkills(false) }, [n])
  useEffect(() => {
    if (!auto || stage >= STAGES - 1) return
    const t = window.setTimeout(() => { setStage(stage + 1); window.setTimeout(() => handle.current?.charge(), 380) }, stage === 0 ? 2600 : 2300)
    return () => window.clearTimeout(t)
  }, [auto, stage, n])
  const hero = useMemo(() => heroOf(world, world, stage, character), [world, stage, character])
  const feel = (id: string) => {
    onFeel(world.id, { choice: id })
    window.setTimeout(() => (n < worlds.length - 1 ? setN(n + 1) : onNext()), 260)
  }
  return (
    <Staged world={world} hero={hero} stage={stage} live={live} skills={skills} progress={progress} handle={handle} onBack={() => (n > 0 ? setN(n - 1) : onBack())}
      top={(
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">World {n + 1} of {worlds.length}</div>
            <div className="display truncate text-[26px] leading-tight" data-world-name>{world.name}</div>
          </div>
          {live && (
            <button onClick={() => { setSkills(!skills); setAuto(false) }} aria-pressed={skills} data-skills className="pressable pointer-events-auto flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 text-[12px] font-medium backdrop-blur-md">
              {skills ? <Mountain size={14} /> : <Network size={14} />}{skills ? 'The place' : 'Skill tree'}
            </button>
          )}
        </div>
      )}>
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="display truncate text-[19px] leading-tight" data-stage-name>{world.stages[stage].name}</div>
            <p className="mt-0.5 line-clamp-2 min-h-[34px] text-[12.5px] leading-snug text-ink-2">{world.stages[stage].moment}</p>
          </div>
          <div className="flex shrink-0 gap-1.5" role="group" aria-label="How far along">
            {world.stages.map((s, i) => (
              <button key={i} aria-label={`Stage ${i + 1}: ${s.name}`} aria-pressed={stage === i} data-stage={i} onClick={() => { setAuto(false); setStage(i) }} className={cx('num flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-semibold transition-colors', i <= stage ? 'bg-accent text-accent-ink' : 'border border-line-strong text-ink-3')}>{i + 1}</button>
            ))}
          </div>
        </div>
      </div>
      <input className="field h-11 text-[15px]" maxLength={200} placeholder="A word on why (if you like)" value={felt?.text ?? ''} onChange={(e) => onFeel(world.id, { text: e.target.value })} data-feel-note aria-label="A word on why" />
      <div>
        <div className="mb-1.5 text-[13px] text-ink-2">{step.ask}</div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={step.ask}>
          {FEELINGS.map((f) => <button key={f.id} role="radio" aria-checked={felt?.choice === f.id} data-feel={f.id} onClick={() => feel(f.id)} className={cx('btn btn-sm', felt?.choice === f.id ? 'btn-primary' : 'btn-outline')}>{f.label}</button>)}
        </div>
      </div>
    </Staged>
  )
}

function Rank({ step, session, onChange, onNext }: { step: Step; session: Session; onChange: (tapped: string[]) => void; onNext: () => void }) {
  const tapped = session.tapped.filter((id) => session.picked.includes(id))
  return (
    <Page step={step} foot={<button disabled={!tapped.length} onClick={onNext} className="btn btn-primary w-full" data-next>Next <ArrowRight size={16} /></button>}>
      <div className="flex flex-col gap-2" data-ranking>
        {session.picked.map((id) => {
          const w = worldById[id], place = tapped.indexOf(id), feel = FEELINGS.find((f) => f.id === session.answers[`feel.${id}`]?.choice)
          return (
            <button key={id} data-rank={id} aria-pressed={place >= 0} onClick={() => onChange(place >= 0 ? tapped.filter((x) => x !== id) : [...tapped, id])} className={cx('pressable flex items-center gap-3 rounded-[18px] border p-2.5 text-left', place >= 0 ? 'border-ink bg-surface-2' : 'border-line bg-surface/70')}>
              <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-[12px]"><Still world={w} /></span>
              <span className="min-w-0 flex-1">
                <span className="display block truncate text-[19px] leading-tight">{w.name}</span>
                {feel && <span className="block text-[12px] text-ink-3">{feel.label}</span>}
              </span>
              <span className={cx('num flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold', place >= 0 ? 'bg-accent text-accent-ink' : 'border border-line-strong text-ink-3')} data-place>{place >= 0 ? place + 1 : ''}</span>
            </button>
          )
        })}
      </div>
    </Page>
  )
}

function Blend({ step, session, live, progress, character, onChange, onBack, onNext }: {
  step: Step; session: Session; live: boolean; progress: number; character: Character
  onChange: (b: { place: string; aura: string }) => void; onBack: () => void; onNext: (b: { place: string; aura: string }) => void
}) {
  const order = rankingOf(session.tapped, session.picked)
  const blend = session.blend ?? { place: order[0], aura: order[1] ?? order[0] }
  const place = worldById[blend.place] ?? worldById[order[0]], aura = worldById[blend.aura] ?? place
  const hero = useMemo(() => heroOf(place, aura, STAGES - 1, character), [place, aura, character])
  // Their own first, then every other: anything may be taken.
  const all = [...order.map((id) => worldById[id]), ...WORLDS.filter((w) => !order.includes(w.id))]
  const row = (part: 'place' | 'aura', label: string) => (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 font-mono text-[10px] tracking-[0.1em] text-ink-3 uppercase">{label}</span>
      <div className="-mr-4 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pr-4 [scrollbar-width:none]" role="radiogroup" aria-label={label} data-blend={part}>
        {all.map((w) => {
          const on = blend[part] === w.id
          return <button key={w.id} role="radio" aria-checked={on} data-from={w.id} onClick={() => onChange({ ...blend, [part]: w.id })} className={cx('pressable flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium', on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface/60 text-ink-2')}><span className="h-2 w-2 rounded-full" style={{ background: w.tokens['--accent'] }} />{w.name.replace('The ', '')}</button>
        })}
      </div>
    </div>
  )
  return (
    <Staged world={place} hero={hero} stage={STAGES - 1} live={live} progress={progress} onBack={onBack}
      top={<div className="display text-[26px] leading-tight">{step.ask}</div>}>
      <p className="text-[13px] leading-snug text-ink-2">{step.hint}</p>
      {row('place', 'Place')}
      {row('aura', 'Light')}
      <button onClick={() => onNext(blend)} className="btn btn-primary w-full" data-next>This one is mine <ArrowRight size={16} /></button>
    </Staged>
  )
}

function Reject({ step, rejected, note, onChange, onNote, onNext }: { step: Extract<Step, { kind: 'reject' }>; rejected: string[]; note: string; onChange: (r: string[]) => void; onNote: (t: string) => void; onNext: () => void }) {
  return (
    <Page step={step} foot={<button onClick={onNext} className={cx('btn w-full', rejected.length ? 'btn-primary' : 'btn-outline')} data-next>{rejected.length ? 'Next' : step.none} <ArrowRight size={16} /></button>}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={step.ask}>
        {WORLDS.map((w) => {
          const on = rejected.includes(w.id)
          return <button key={w.id} aria-pressed={on} data-reject={w.id} onClick={() => onChange(on ? rejected.filter((x) => x !== w.id) : [...rejected, w.id])} className={cx('pressable rounded-full border px-3.5 py-2 text-[14px]', on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface/70 text-ink')}>{w.name}</button>
        })}
      </div>
      {rejected.length > 0 && <input className="field mt-4 text-[16px]" maxLength={300} placeholder="Why not? (if you like)" value={note} onChange={(e) => onNote(e.target.value)} data-reject-note aria-label="Why not" />}
    </Page>
  )
}

function Contact({ step, account, onDone }: { step: Step; account: boolean; onDone: (c: { name?: string; email?: string; account?: boolean } | null) => void }) {
  const [yes, setYes] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [mine, setMine] = useState(false)
  const ready = /\S+@\S+\.\S+/.test(email)
  return (
    <Page step={step} foot={yes
      ? <button disabled={!ready} onClick={() => onDone({ name, email, account: mine })} className="btn btn-primary w-full" data-finish>Finish <ArrowRight size={16} /></button>
      : <button onClick={() => onDone(null)} className="btn btn-outline w-full" data-finish>No thanks. Finish <ArrowRight size={16} /></button>}>
      {!yes ? (
        <button onClick={() => setYes(true)} className={choice(false)} data-invite>Yes, ask me first<ArrowRight size={16} /></button>
      ) : (
        <div className="flex flex-col gap-2.5">
          <input className="field text-[16px]" maxLength={80} placeholder="Your first name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} data-name aria-label="Your first name" />
          <input className="field text-[16px]" type="email" inputMode="email" maxLength={160} placeholder="Your email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} data-email aria-label="Your email address" />
          {account && (
            <label className="mt-1 flex items-center gap-2.5 text-[13.5px] text-ink-2">
              <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} data-account />
              Say that these answers are from my Aurathletics account
            </label>
          )}
          <button onClick={() => setYes(false)} className="self-start py-1 text-[13px] text-ink-3 underline">I would rather not</button>
        </div>
      )}
    </Page>
  )
}

function Done({ session, sent, gone, onRetry, onAgain, onTakeBack, onOpen }: { session: Session; sent: Sent | 'sending' | null; gone: boolean; onRetry: () => void; onAgain: () => void; onTakeBack: () => void; onOpen: () => void }) {
  const mine = session.blend ? worldById[session.blend.place] : session.picked[0] ? worldById[rankingOf(session.tapped, session.picked)[0]] : undefined
  const [shared, setShared] = useState(false)
  const [sure, setSure] = useState(false)
  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}why`
    try {
      if (navigator.share) await navigator.share({ title: 'The Why Behind Movement', text: 'Why do you train? Five minutes, and you get to step into the worlds Aurathletics is sketching.', url })
      else { await navigator.clipboard.writeText(url); setShared(true) }
    } catch { /* they closed the share sheet */ }
  }
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" data-done>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {mine && !gone && <Still world={mine} className="opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-b from-bg/20 via-bg/70 to-bg" />
      </div>
      <div className="safe-top relative flex min-h-0 flex-1 flex-col justify-end px-6 pb-6">
        <div className="mx-auto w-full max-w-[520px]">
          {gone ? (
            <>
              <h1 className="display text-[40px] leading-[1.05]">Your answers are deleted.</h1>
              <p className="mt-3 text-[15px] leading-snug text-ink-2">Nothing of them is kept, here or with us.</p>
            </>
          ) : (
            <>
              <h1 className="display text-[46px] leading-[1.02]">Thank you.</h1>
              <p className="mt-3 text-[16px] leading-snug text-ink-2">{mine ? `${mine.name} it is, for now. What you told us shapes what we build next.` : 'What you told us shapes what we build next.'}</p>
              <p className="mt-4 text-[13px] leading-snug text-ink-2" data-saved role="status">
                {sent === 'sent' && (session.invited ? 'Your answers are saved, and we will ask you first.' : 'Your answers are saved, without a name.')}
                {sent === 'sending' && 'Saving your answers…'}
                {sent === 'kept' && 'We could not reach Aurathletics just now. Your answers are kept on this device and are sent when you open this link again.'}
                {sent === 'off' && 'This is a version without a server: your answers are kept on this device only.'}
              </p>
              {sent === 'kept' && <button onClick={onRetry} className="mt-2 text-[13px] underline" data-retry>Try again now</button>}
            </>
          )}
        </div>
      </div>
      <div className="safe-bottom relative shrink-0 px-6 pb-5">
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-2.5">
          {!gone && <button onClick={share} className="btn btn-primary w-full" data-share><Share2 size={16} /> {shared ? 'Link copied' : 'Pass it on to someone who trains'}</button>}
          <button onClick={onOpen} className="btn btn-outline w-full" data-open-app>Open Aurathletics</button>
          <div className="flex items-center justify-center gap-5 pt-1 text-[12.5px] text-ink-3">
            <button onClick={onAgain} className="underline" data-again>Answer again</button>
            {!gone && (sure
              ? <button onClick={onTakeBack} className="underline" data-take-back-sure>Yes, delete them</button>
              : <button onClick={() => setSure(true)} className="underline" data-take-back>Delete my answers</button>)}
          </div>
        </div>
      </div>
    </div>
  )
}
