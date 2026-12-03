import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Check, ChevronDown, Eye, Lock, Mountain, Shirt, Sparkles, SwatchBook, UserRound, type LucideIcon } from 'lucide-react'
import { exerciseById } from '@/domain/catalog'
import { useAthleteModel, useIsAdmin } from '@/data/hooks'
import { useStore } from '@/data/store'
import { MUSCLE_GLOW, performerOf, stageTheme, type Look } from '@/theme/cast'
import { MIN_INTENSITY, formsFor, personalOf, type CharacterId } from '@/theme/personal'
import { THEMES, UNIVERSES, finishOf, formOf, posterOf, type ThemeId } from '@/theme/themes'
import { useStanding, useThemeId, useWearing } from '@/theme/useTheme'
import { SLOT_NAMES, WEARS, WEAR_COLOURS, WEAR_SLOTS, piecesOf, takenOff, wearById, wearColour, wearIn, wornOf, type WearSlot } from '@/theme/wear'
import { Toggle, useWide } from '@/ui/primitives'
import { Stage3D } from '@/ui/Stage3D'
import { notch } from '@/lib/sound'
import type { CloseUp } from '@/visual/player'
import { isCurrentRevision } from '@/visual/revisions'
import { PLAIN, PLAIN_CHOICE, isSceneReleased, sceneFor, scenesOn, stageKeyOf } from '@/visual/scenes'
import { cx } from '@/lib/format'

type Preview = 'base' | 'muscles' | 'aura'
/** What is being chosen: the Aura on the character, what it wears, where it stands, who it is, how it is looked at. */
type Tab = 'aura' | 'wear' | 'place' | 'body' | 'view'

const PREVIEW_MUSCLES = { primary: ['chest', 'abs', 'quads'] as const, secondary: ['delts', 'obliques', 'biceps'] as const, stabilizers: [] as const }
/** Dressing a part of the body, the camera moves in on it. */
const LOOKS_AT: Record<WearSlot, CloseUp> = { head: 'head', ears: 'head', neck: 'neck', top: 'top', hands: 'hands', legs: 'legs', feet: 'feet', small: 'middle' }

/**
 * The athlete's own Studio: which of the two characters is theirs, the Aura
 * it wears and how strongly, what it has on, where it stands, its finish.
 *
 * Built the way a game lets you make a character (the owner's brief,
 * 2026-12-03): the character stands in the whole screen and stays in sight,
 * and everything there is to choose lies over it in one dock: a row of
 * things to choose between (`Tab`), and for the one that is open, its choices
 * side by side, to be swiped through. A choice is worn the moment it is
 * touched, and saved. The dock tells the stage how much of it it covers, so
 * the character stands in the part that is free; closed (a touch on the
 * character, the small arrow, or the open tab), the character has the screen. With room for two columns the dock stands beside the stage.
 *
 * It fills whatever it is put in (give that a size, and make it `relative`).
 * It previews; it does not generate, review or publish anything. This file
 * brings the movements with it: load it lazily.
 *
 * `theme` shows the Studio for a theme being tried in the Personalize flow
 * before it has been chosen. `onBack` and `onTheme` put a way out and a way
 * to another theme at its top.
 */
export function CharacterStudio({ theme, onBack, onTheme }: { theme?: ThemeId; onBack?: () => void; onTheme?: () => void }) {
  const admin = useIsAdmin()
  const meId = useStore((s) => s.meId)
  const me = useStore((s) => (s.meId ? s.athletes[s.meId] : undefined))
  const setStyle = useStore((s) => s.setStyle)
  const demos = useStore((s) => s.demos)
  const standing = useStanding()
  const worn = useWearing()
  const model = useAthleteModel(meId)
  const personal = personalOf(me)
  const shownTheme = theme ?? worn.theme
  const pageTheme = useThemeId()
  const wide = useWide()

  const universe = THEMES[shownTheme].universe
  const u = UNIVERSES[universe]
  const character: CharacterId = personal.character ?? 'male'
  const forms = formsFor(universe, standing, admin)
  const saved = forms.find((f) => f.form.id === personal.forms[universe] && f.unlocked) ?? forms[0]

  // The place the character stands in: chosen for each stage, on this device, from what has been released.
  const stage = stageKeyOf(universe, THEMES[shownTheme].variant)
  const chosen = useStore((s) => s.settings.scenes)
  const releasedPlaces = useStore((s) => s.auraSettings.scenes) ?? {}
  const setSettings = useStore((s) => s.setSettings)
  const places = scenesOn(stage).filter((p) => admin || isSceneReleased(p.id, releasedPlaces))
  const place = sceneFor(stage, chosen?.[stage], releasedPlaces, admin)
  const backgrounds = [{ id: '', signature: false, ...PLAIN[stage] }, ...places]

  const wears = WEARS.includes(universe)
  const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
    { id: 'aura', label: u.forms === 'Aura' ? 'Aura' : u.forms, icon: Sparkles },
    ...(wears ? [{ id: 'wear' as const, label: 'Wear', icon: Shirt }] : []),
    ...(places.length ? [{ id: 'place' as const, label: 'Place', icon: Mountain }] : []),
    { id: 'body', label: 'Body', icon: UserRound },
    { id: 'view', label: 'View', icon: Eye },
  ]

  const [tab, setTab] = useState<Tab>('aura')
  /** The dock shows its choices, or only its row of tabs: then the character has the screen. */
  const [open, setOpen] = useState(true)
  const [preview, setPreview] = useState<Preview>('aura')
  /** A form being looked at. A locked one can be seen here, and is never saved. */
  const [trying, setTrying] = useState<string | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  /** Which part of the body is being dressed. */
  const [slot, setSlot] = useState<WearSlot>('head')
  const shown = forms.find((f) => f.form.id === trying) ?? saved
  /** What is on: what was chosen, over what a character starts with. */
  const dressed = wornOf(personal.wear)
  const on = dressed[slot]
  const at = tabs.some((t) => t.id === tab) ? tab : 'aura'

  const look: Look = { theme: shownTheme, universe, character, form: formOf(universe, shown.form.id), finish: finishOf(universe, personal.finishes[universe]), intensity: personal.intensity / 100, scene: place, wear: wears ? piecesOf(personal.wear) : undefined }

  // Only what the owner has approved moves here: the published demonstrations of this character.
  const moves = useMemo(
    () => demos.filter((d) => d.kind === 'animation' && d.status === 'published' && d.slot === character && d.animation && isCurrentRevision(d.animation.motion, d.animation.revision)).slice(0, 8),
    [demos, character],
  )
  const move = moves.find((m) => m.exerciseId === moving)?.animation

  const cast = [performerOf(look, {
    motion: move?.motion ?? null, revision: move?.revision,
    muscles: preview === 'muscles' ? (move ? 'exercise' : { primary: [...PREVIEW_MUSCLES.primary], secondary: [...PREVIEW_MUSCLES.secondary], stabilizers: [] }) : null,
    aura: preview === 'aura' ? (move ? 'living' : 'full') : 'off',
  })]

  /** Opening a tab shows the character the way that suits what is chosen there: bare of its Aura to be dressed, in it to choose one. */
  const go = (next: Tab) => {
    if (next === at && !wide) return setOpen(!open)
    setTab(next); setOpen(true)
    if (next === 'wear' || next === 'body') setPreview('base')
    if (next === 'aura') setPreview('aura')
  }
  const pick = (act: () => void) => { notch(); act() }

  // How much of the stage the top and the dock cover: the character is kept in what is left, and glides there as the dock changes.
  const top = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null)
  const [cover, setCover] = useState({ top: 64, bottom: 280 })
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
  }, [])
  // What is worn already is brought into sight when its row is shown.
  useEffect(() => {
    const el = row.current, has = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (el && has && el.scrollWidth > el.clientWidth) el.scrollTo({ left: has.offsetLeft - (el.clientWidth - has.offsetWidth) / 2, behavior: 'auto' })
  }, [at, slot, open])

  const cls = model?.aura.cls.current.label
  const closeUp: CloseUp | null = at === 'wear' && open && !move ? LOOKS_AT[slot] : null
  const over = stageTheme(shownTheme)

  // ── What each tab says about the choice made, and its choices ────────────
  const placeNow = backgrounds.find((b) => b.id === (place ?? '')) ?? backgrounds[0]
  const head: Record<Tab, { title: string; line: string; note?: ReactNode }> = {
    aura: {
      title: shown.form.name,
      line: shown.unlocked ? shown.form.line : `${shown.need} to make it yours.`,
      note: trying && shown !== saved
        ? <button className="underline decoration-line-strong underline-offset-4" onClick={() => setTrying(null)}>Back to {saved.form.name}</button>
        : admin ? 'As an administrator you can wear every one. Athletes earn them.' : undefined,
    },
    wear: {
      title: on && wearById[on.item] ? wearById[on.item].name : `${SLOT_NAMES[slot]}: nothing`,
      line: on && wearById[on.item] ? wearById[on.item].line : 'One thing to a part of the body. Mix them as you like.',
    },
    place: { title: placeNow.name, line: `${placeNow.line} Behind your character wherever it demonstrates an exercise, on this device.`, note: admin ? 'You see every one. Athletes see those you switch on in Studio → Characters.' : undefined },
    body: { title: `${character === 'male' ? 'Male' : 'Female'} · ${look.finish.name}`, line: 'Saved as you choose. Official assessments always show the standard Aura character, so every athlete is tested the same way.' },
    view: { title: preview === 'base' ? 'Base' : preview === 'muscles' ? 'Working muscles' : `Full ${u.forms === 'Aura' ? 'Aura' : 'power'}`, line: move ? `Performing ${exerciseById[moving!]?.name ?? 'an exercise'}.` : 'Look at your character at rest, with its muscles lit, or in its Aura. Drag it to turn it.' },
  }

  const card = 'pressable relative shrink-0 snap-start overflow-hidden rounded-[18px] border text-left transition-colors lg:shrink'
  const ring = (id: string) => <motion.span layoutId={`studio-pick-${id}`} className="pointer-events-none absolute inset-0 rounded-[18px] border-[1.5px] border-ink" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />

  const choices: Record<Tab, ReactNode> = {
    aura: forms.map(({ form, unlocked, progress }) => {
      const mine = saved.form.id === form.id, looking = shown.form.id === form.id
      return (
        <button
          key={form.id} aria-pressed={looking} data-form={form.id}
          onClick={() => pick(() => { if (unlocked) { setStyle({ forms: { [universe]: form.id } }, 'character'); setTrying(null) } else setTrying(form.id); setPreview('aura') })}
          className={cx(card, 'flex h-[104px] w-[104px] flex-col items-start justify-between p-3 lg:w-auto', looking ? 'border-transparent bg-surface-2' : 'border-line bg-surface/70 hover:border-line-strong')}
        >
          <span className="flex w-full items-start justify-between">
            <span className="h-7 w-7 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff 0%, ${form.colour} 38%, transparent 78%)`, boxShadow: `0 0 18px ${form.colour}`, opacity: unlocked ? 1 : 0.55 }} />
            {mine ? <Check size={14} /> : !unlocked ? <Lock size={12} className="text-ink-3" /> : null}
          </span>
          <span className={cx('display line-clamp-2 text-[15.5px] leading-[1.08]', !unlocked && 'text-ink-2')}>{form.name}</span>
          {!unlocked && <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-surface-3"><span className="block h-full" style={{ width: `${Math.round(progress * 100)}%`, background: form.colour }} /></span>}
          {looking && ring('aura')}
        </button>
      )
    }),
    wear: [
      <button
        key="none" aria-pressed={!on} data-wear-item="none" onClick={() => pick(() => setStyle({ wear: { [slot]: takenOff(slot) } }, 'character'))}
        className={cx(card, 'flex h-[76px] w-[92px] items-end p-3 lg:w-auto', !on ? 'border-transparent bg-surface-2' : 'border-line bg-surface/70 hover:border-line-strong')}
      >
        <span className="text-[13px] font-medium text-ink-2">Nothing</span>
        {!on && ring('wear')}
      </button>,
      ...wearIn(slot).map((w) => {
        const has = on?.item === w.id, c = wearColour(on?.colour)
        return (
          <button
            key={w.id} aria-pressed={has} data-wear-item={w.id}
            onClick={() => pick(() => setStyle({ wear: { [slot]: { item: w.id, colour: on?.colour ?? WEAR_COLOURS[0].id } } }, 'character'))}
            className={cx(card, 'flex h-[76px] w-[124px] flex-col justify-between p-3 lg:w-auto', has ? 'border-transparent bg-surface-2' : 'border-line bg-surface/70 hover:border-line-strong')}
          >
            <span className="flex items-center justify-between">
              <span className="h-2 w-7 rounded-full" style={{ background: has && !w.fixed ? `linear-gradient(90deg, ${c.main} 64%, ${c.trim} 64%)` : w.fixed ? 'linear-gradient(90deg, #d8f2ff, #7fc4ea)' : 'var(--surface-3)' }} />
              {has && <Check size={14} />}
            </span>
            <span className="line-clamp-2 text-[13px] leading-tight font-medium">{w.name}</span>
            {has && ring('wear')}
          </button>
        )
      }),
    ],
    place: backgrounds.map((b) => {
      const has = (place ?? '') === b.id
      return (
        <button
          key={b.id || 'plain'} aria-pressed={has} data-place={b.id || 'plain'}
          onClick={() => pick(() => setSettings({ scenes: { ...chosen, [stage]: b.id || PLAIN_CHOICE } }))}
          className={cx(card, 'flex h-[92px] w-[128px] flex-col justify-end p-2.5 lg:w-auto', has ? 'border-transparent' : 'border-line hover:border-line-strong')}
          style={{ background: `linear-gradient(160deg, ${b.swatch[0]} 8%, ${b.swatch[1]} 72%)` }}
        >
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          {has && <Check size={14} className="absolute top-2.5 right-2.5 text-white" />}
          <span className="relative text-[12.5px] leading-tight font-medium text-white">{b.name}</span>
          {b.signature && <span className="relative mt-0.5 font-mono text-[9px] tracking-[0.12em] text-white/70 uppercase">Signature</span>}
          {has && ring('place')}
        </button>
      )
    }),
    body: [
      ...(['male', 'female'] as const).map((c) => {
        const has = character === c
        return (
          <button
            key={c} aria-pressed={has} data-character={c} onClick={() => pick(() => setStyle({ character: c }, 'character'))}
            className={cx(card, 'h-[104px] w-[86px] lg:w-auto', has ? 'border-transparent' : 'border-line hover:border-line-strong')}
          >
            <img src={`${import.meta.env.BASE_URL}${posterOf(shownTheme, c)}`} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_18%]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <span className="absolute inset-x-2.5 bottom-2 text-[12.5px] font-medium text-white">{c === 'male' ? 'Male' : 'Female'}</span>
            {has && ring('character')}
          </button>
        )
      }),
      <span key="rule" aria-hidden="true" className="mx-1 w-px shrink-0 self-stretch bg-line lg:hidden" />,
      ...u.finishes.map((f) => {
        const has = look.finish.id === f.id
        return (
          <button
            key={f.id} aria-pressed={has} data-finish={f.id} onClick={() => pick(() => setStyle({ finishes: { [universe]: f.id } }, 'character'))}
            className={cx(card, 'flex h-[104px] w-[92px] flex-col items-start justify-between p-3 lg:w-auto', has ? 'border-transparent bg-surface-2' : 'border-line bg-surface/70 hover:border-line-strong')}
          >
            <span className="relative h-9 w-9 rounded-full" style={{ background: f.skin }}>
              <span className="absolute -right-0.5 -bottom-0.5 h-4 w-4 rounded-full border-2 border-(--surface-2)" style={{ background: universe === 'aura' ? f.hair : f.accent }} />
            </span>
            <span className="text-[12.5px] leading-tight font-medium">{f.name}</span>
            {has && ring('finish')}
          </button>
        )
      }),
    ],
    view: [{ id: '', name: 'Standing' }, ...moves.map((m) => ({ id: m.exerciseId, name: exerciseById[m.exerciseId]?.name ?? m.exerciseId }))].map((m) => {
      const has = (moving ?? '') === m.id
      return (
        <button
          key={m.id || 'standing'} aria-pressed={has} data-move={m.id || 'standing'} onClick={() => pick(() => setMoving(m.id || null))}
          className={cx(card, 'flex h-[64px] w-[128px] items-end p-3 lg:w-auto', has ? 'border-transparent bg-surface-2' : 'border-line bg-surface/70 hover:border-line-strong')}
        >
          <span className="line-clamp-2 text-[13px] leading-tight font-medium">{m.name}</span>
          {has && ring('move')}
        </button>
      )
    }),
  }

  const chip = (active: boolean) => cx('pressable relative shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium', active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface/60 text-ink-2 hover:border-line-strong')
  /** What a tab has besides its row of choices: the parts of the body, how strong, which state. */
  const extra: Partial<Record<Tab, ReactNode>> = {
    aura: (
      <label className="flex items-center gap-3 px-4 lg:px-5" data-intensity>
        <span className="font-mono text-[10.5px] tracking-[0.1em] text-ink-2 uppercase">Intensity</span>
        <input
          type="range" min={MIN_INTENSITY} max={100} step={5} value={personal.intensity} aria-label="Aura intensity"
          onChange={(e) => { setStyle({ intensity: Number(e.target.value) }); setPreview('aura') }}
          className="h-1.5 min-w-0 flex-1 cursor-pointer" style={{ accentColor: shown.form.colour }}
        />
        <span className="num w-9 text-right text-[12px] text-ink-2">{personal.intensity}%</span>
      </label>
    ),
    wear: (
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pt-0.5 lg:flex-wrap lg:px-5" role="tablist" aria-label="What to dress">
        {WEAR_SLOTS.map((sl) => (
          <button key={sl} role="tab" aria-selected={slot === sl} data-wear-slot={sl} onClick={() => pick(() => setSlot(sl))} className={chip(slot === sl)}>
            {SLOT_NAMES[sl]}
            {dressed[sl] && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-(--accent) ring-2 ring-(--bg)" />}
          </button>
        ))}
      </div>
    ),
    view: (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 lg:px-5">
        <div className="flex gap-1.5" role="radiogroup" aria-label="How the character is shown">
          {([['base', 'Base'], ['muscles', 'Muscles'], ['aura', `Full ${u.forms === 'Aura' ? 'Aura' : 'power'}`]] as const).map(([v, label]) => (
            <button key={v} role="radio" aria-checked={preview === v} data-preview={v} onClick={() => pick(() => setPreview(v))} className={chip(preview === v)}>{label}</button>
          ))}
        </div>
        <span className="flex items-center gap-2.5 text-[12.5px] text-ink-2" title="Light them up when your character demonstrates an exercise">
          <span className="h-2 w-2 rounded-full" style={{ background: MUSCLE_GLOW[universe] }} />Muscles in exercises
          <Toggle on={personal.muscles} onChange={(muscles) => setStyle({ muscles })} label="Show working muscles" />
        </span>
      </div>
    ),
  }
  /** The colours of the thing worn, when it has any to choose. */
  const colours = at === 'wear' && on && wearById[on.item] && !wearById[on.item].fixed && (
    <div className="flex items-center gap-2 px-4 lg:px-5" role="radiogroup" aria-label="Colour">
      {WEAR_COLOURS.map((c) => (
        <button
          key={c.id} role="radio" aria-checked={on.colour === c.id} aria-label={c.name} title={c.name} data-wear-colour={c.id}
          onClick={() => pick(() => setStyle({ wear: { [slot]: { item: on.item, colour: c.id } } }, 'character'))}
          className={cx('pressable h-8 w-8 rounded-full border-2 p-[2px]', on.colour === c.id ? 'border-ink' : 'border-transparent')}
        >
          <span className="block h-full w-full rounded-full border border-line" style={{ background: `linear-gradient(135deg, ${c.main} 62%, ${c.trim} 62%)` }} />
        </button>
      ))}
      <span className="ml-1 text-[12px] text-ink-2">{wearColour(on.colour).name}</span>
    </div>
  )

  return (
    <div data-studio data-theme={over} data-scheme={THEMES[over].scheme} className="absolute inset-0 overflow-hidden bg-(--stage) text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_420px]">
      {/* The stage: the character, in the whole of it. */}
      <div className="absolute inset-0 lg:relative lg:inset-auto" data-studio-frame>
        <Stage3D
          cast={cast} fill safe={{ top: cover.top, bottom: wide ? 0 : cover.bottom }} controls="spin" activate="large" margin={preview === 'aura' ? 1.2 : 1.06}
          closeUp={closeUp} opens={place ? THEMES[shownTheme].opens : undefined} label={`Your character, ${shown.form.name}`}
          // On a phone a touch on the character puts the dock away, and the next brings it back (the owner's request, 2026-12-03); a drag still turns it.
          onTap={wide ? undefined : () => setOpen((was) => !was)}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 to-transparent" />
        <div ref={top} className="safe-top pointer-events-none absolute inset-x-0 top-0">
          <div className="flex items-center gap-3 px-4 pt-3 pb-2 lg:px-6 lg:pt-5">
            {onBack && <button aria-label="Back to profile" onClick={onBack} className="pressable pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 text-white backdrop-blur-md"><ArrowLeft size={17} /></button>}
            {/* Whose character it is: the athlete, and the class their Aura has reached. */}
            <div className="min-w-0 flex-1 text-white" data-nameplate>
              <div className="truncate font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">Character Studio<span className="hidden sm:inline"> · {THEMES[shownTheme].name}</span></div>
              <div className="display mt-0.5 truncate text-[21px] leading-tight lg:text-[26px]">{me?.name ?? 'Your character'}{cls && <span className="ml-2 align-middle font-sans text-[11.5px] font-medium tracking-wide text-white/70">{cls}{model ? ` · ${Math.round(model.aura.aura).toLocaleString('en')} Aura` : ''}</span>}</div>
            </div>
            {onTheme && <button onClick={onTheme} aria-label="Change theme" title="Change theme" className="pressable pointer-events-auto flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 text-[12px] font-medium text-white backdrop-blur-md"><SwatchBook size={15} /><span className="hidden sm:inline">Theme</span></button>}
          </div>
        </div>
      </div>

      {/* The dock: what is chosen, its choices side by side, and the row of things to choose between. */}
      <div
        ref={dock} data-dock data-open={open || wide} data-theme={wide ? pageTheme : over}
        className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-[26px] border-t border-line bg-(--bg)/72 text-ink shadow-[0_-18px_50px_-18px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150 lg:relative lg:inset-auto lg:h-full lg:overflow-y-auto lg:rounded-none lg:border-t-0 lg:border-l lg:bg-(--bg) lg:shadow-none lg:backdrop-blur-none"
      >
        <nav className="safe-bottom order-last grid border-t border-line/70 lg:order-first lg:border-t-0 lg:border-b lg:px-3 lg:pt-4 lg:pb-2" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist" aria-label="What to choose">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = at === id && (open || wide)
            return (
              <button key={id} role="tab" aria-selected={active} data-studio-tab={id} onClick={() => go(id)} className="group relative flex h-[58px] flex-col items-center justify-center gap-1">
                {active && <motion.span layoutId="studio-tab" className="absolute inset-x-2 inset-y-1.5 rounded-2xl bg-surface-2" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}
                <Icon size={19} strokeWidth={active ? 2.1 : 1.7} className={cx('relative transition-colors', active ? 'text-(--accent)' : 'text-ink-3 group-hover:text-ink-2')} />
                <span className={cx('relative text-[10.5px] font-medium tracking-wide transition-colors', active ? 'text-ink' : 'text-ink-3 group-hover:text-ink-2')}>{label}</span>
              </button>
            )
          })}
        </nav>

        {(open || wide) && (
          <motion.div key={at} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-3 pt-1 pb-3.5 lg:gap-4 lg:pt-5" data-studio-panel={at}>
            {/* Closing the dock gives the character the screen; touching a tab opens it again. */}
            <button aria-label="Hide the choices" onClick={() => setOpen(false)} className="mx-auto -mb-1.5 flex h-6 w-16 items-center justify-center text-ink-3 lg:hidden"><ChevronDown size={18} /></button>
            <div className="flex min-h-[58px] items-start gap-3 px-4 lg:min-h-0 lg:px-5">
              <div className="min-w-0 flex-1">
                <motion.h2 key={head[at].title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="display truncate text-[22px] leading-tight lg:text-[28px]" data-studio-title>{head[at].title}</motion.h2>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ink-2 lg:line-clamp-none lg:text-[13px] lg:leading-relaxed">{head[at].line}{head[at].note && <span className="text-ink-3"> {head[at].note}</span>}</p>
              </div>
              {at === 'aura' && !shown.unlocked && <span className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-ink-2 uppercase"><Lock size={11} />{Math.round(shown.progress * 100)}%</span>}
            </div>
            {extra[at]}
            <div ref={row} className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-5" data-studio-choices={at} {...(at === 'place' ? { 'data-places': '' } : at === 'wear' ? { 'data-wear': '' } : {})}>
              {choices[at]}
            </div>
            {colours}
          </motion.div>
        )}
      </div>
    </div>
  )
}
