import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { LocateFixed } from 'lucide-react'
import type { DisciplineId } from '@/domain/types'
import { DISCIPLINES, disciplineById, skillById } from '@/domain/catalog'
import { worldOf, worldState } from '@/domain/world'
import { useMe } from '@/data/hooks'
import { useStore } from '@/data/store'
import { performerOf } from '@/theme/cast'
import { useWearing } from '@/theme/useTheme'
import { SkillSheet } from '@/features/tree/SkillSheet'
import { ViewSwitch } from '@/features/tree/ViewSwitch'
import { RatingSheet } from '@/features/shared/Explainers'
import { useTour } from '@/features/journey/Tour'
import { lockScroll } from '@/ui/scrollLock'
import type { WorldHandle } from '@/visual/world/World3D'
import { cx, dvar } from '@/lib/format'

const World3D = lazy(() => import('@/visual/world/World3D'))

/**
 * The skills as a world to go through (the owner's brief, 2026-12-04): what the Skills tab opens on, since his
 * decision of 2026-12-09, with the plain tree one switch away (`Skills.tsx`). He judges it an early version, well
 * short of what the world is to become, and offers it until that exists.
 *
 * Everything it shows is worked out from the skill tree (`src/domain/world.ts`); touching a stone opens the same
 * sheet the tree opens, so nothing that can be done there is missing here: the rating's explanation, a course of
 * one's own that begins here, a skill just reached. It fills the screen under the Shell's navigation and stays
 * clear of it.
 */
export default function WorldPage({ start, onPlain, onFail }: {
  /** The discipline that was open in the tree, when coming from it. */
  start?: DisciplineId
  /** To the plain tree, in the discipline open here. */
  onPlain: (discipline: DisciplineId) => void
  /** This device could not draw the world. */
  onFail: (discipline: DisciplineId) => void
}) {
  const me = useMe()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const asked = params.get('d') as DisciplineId | null
  const [discipline, setDiscipline] = useState<DisciplineId>(DISCIPLINES.some((d) => d.id === asked) ? asked! : start ?? me.aura.peak?.discipline ?? 'handstand')
  const [open, setOpen] = useState<string | null>(skillById[params.get('s') ?? ''] ? params.get('s') : null)
  const [ratingOpen, setRatingOpen] = useState(false)
  const [api, setApi] = useState<WorldHandle | null>(null)
  const worn = useWearing()
  useEffect(() => lockScroll(), [])
  // What the address asked for is read once, as the tree reads it.
  useEffect(() => { if (params.has('s') || params.has('d')) setParams({}, { replace: true }) }, [params, setParams])

  /** A course of their own that waits for them to have been through their skills. */
  const ownCourse = useStore((s) => s.courses.find((c) => c.personal && c.status !== 'archived' && s.enrollments.some((e) => e.courseId === c.id && e.athleteId === s.meId && !e.plan)))
  const reached = useMemo(() => Object.values(me.statuses).filter((s) => s.state === 'mastered').length, [me.statuses])

  // A skill mastered since this was last open: the world goes to its stone and a light stands on it, once. While the
  // unlock moment covers the screen it waits behind it, so it is seen.
  const waiting = useStore((s) => (s.ascents ?? []).find((id) => skillById[id]))
  const takeAscent = useStore((s) => s.takeAscent)
  const celebrating = useStore((s) => s.celebrations.length > 0)
  useEffect(() => {
    if (!waiting || open || ratingOpen || celebrating) return
    const d = skillById[waiting].discipline
    if (d !== discipline) return setDiscipline(d)
    if (api?.discipline !== discipline) return
    takeAscent(waiting)
    api.ascend(waiting)
  }, [waiting, open, ratingOpen, celebrating, discipline, api, takeAscent])

  // The introduction speaks of every skill from the first to the hardest: the world is climbed while it does.
  useEffect(() => {
    if (api && useTour.getState().open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) api.climb()
  }, [api])

  // The Shell's navigation lies over the foot of the screen on a phone: what is written there stays above it.
  const [under, setUnder] = useState(0)
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('[data-tabbar]')
    if (!bar) return
    const read = () => setUnder(bar.offsetHeight)
    read()
    const watch = new ResizeObserver(read)
    watch.observe(bar)
    return () => watch.disconnect()
  }, [])

  const world = worldOf(discipline)
  const state = useMemo(() => worldState(world, me.statuses, me.athlete.goals), [world, me.statuses, me.athlete.goals])
  const hero = useMemo(() => performerOf(worn), [worn])
  const rating = me.ratings[discipline]
  const goTo = (id: string) => { const s = skillById[id]; if (s && s.discipline !== discipline) setDiscipline(s.discipline); api?.lookAt(id); setOpen(id) }

  return (
    <div className="fixed inset-0 z-20 bg-black text-white lg:left-[232px]" data-world-page data-tour="tree">
      <Suspense fallback={null}>
        <World3D key={discipline} discipline={discipline} state={state} statuses={me.statuses} hero={hero} glow={worn.form.colour} onOpen={setOpen} handle={setApi} start={open ?? undefined} onFail={() => onFail(discipline)} />
      </Suspense>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />
      <header className="safe-top pointer-events-none absolute inset-x-0 top-0">
        <div className="flex items-center gap-3 px-4 pt-3 lg:px-8 lg:pt-6">
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.mastered} of {world.spots.length} reached</div>
            <h1 className="display truncate text-[22px] leading-tight">{disciplineById[discipline].name}</h1>
          </div>
          <ViewSwitch view="world" over onChange={() => onPlain(discipline)} />
          <button onClick={() => setRatingOpen(true)} aria-label={`Your ${disciplineById[discipline].name} rating, explained`} data-world-rating className="pressable display num pointer-events-auto text-[30px] leading-none" style={{ color: dvar(discipline) }}>{rating.rating || '—'}</button>
        </div>
        <div className="no-scrollbar pointer-events-auto mt-2.5 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:px-8">
          {DISCIPLINES.map((d) => (
            <button key={d.id} onClick={() => setDiscipline(d.id)} data-world-tab={d.id} className={cx('pressable shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium backdrop-blur-md', d.id === discipline ? 'border-transparent text-black' : 'border-white/15 bg-black/30 text-white/80')} style={d.id === discipline ? { background: dvar(d.id) } : undefined}>{d.short}</button>
          ))}
        </div>
        {/* A course of one's own begins here: once they have seen how far they are, the way on to their weeks. */}
        {ownCourse && (
          <div className="mt-1.5 px-4 lg:px-8">
            <button onClick={() => navigate(`/train/course/${ownCourse.id}/start`)} data-own-ready className="pressable pointer-events-auto flex w-full max-w-[520px] items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-left backdrop-blur-xl">
              <span className="min-w-0">
                <span className="block truncate font-mono text-[9.5px] tracking-[0.14em] text-white/65 uppercase">{ownCourse.title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug">Log what you can do. Then build your {ownCourse.weeks.length} weeks</span>
              </span>
              <span className={cx('shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold', reached ? 'bg-white text-black' : 'border border-white/25 text-white')}>I know where I stand</span>
            </button>
          </div>
        )}
      </header>

      {/* On the horizon: the next one or two places to go. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pt-10 lg:px-8" style={{ paddingBottom: under ? under + 12 : 'max(16px, env(safe-area-inset-bottom))' }} data-world-dock>
        <div className="mb-2 flex items-center justify-between lg:max-w-[640px]">
          <span className="font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.horizon.length ? 'On your horizon' : 'Everything here is reached'}</span>
          <button onClick={() => api?.lookAt(state.here)} className="pressable pointer-events-auto flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 text-[11.5px] backdrop-blur-md" data-world-here><LocateFixed size={13} />Where I am</button>
        </div>
        <div className="flex gap-2 lg:max-w-[640px]">
          {state.horizon.map((id) => {
            const s = skillById[id], st = me.statuses[id]
            return (
              <button key={id} onClick={() => goTo(id)} data-horizon={id} className="pressable pointer-events-auto min-w-0 flex-1 overflow-hidden rounded-2xl border border-white/15 bg-black/45 p-3 text-left backdrop-blur-xl">
                <div className="display truncate text-[17px] leading-tight">{s.label[0]}</div>
                <div className="mt-0.5 truncate font-mono text-[10px] tracking-[0.06em] text-white/60">{s.label[1]}{state.path.has(id) ? ' · on your way' : ''}</div>
                <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${Math.round((st?.progress ?? 0) * 100)}%`, background: dvar(discipline) }} /></div>
              </button>
            )
          })}
        </div>
      </div>

      <SkillSheet skillId={open} onClose={() => setOpen(null)} onOpenSkill={goTo} />
      <RatingSheet rating={rating} open={ratingOpen} onClose={() => setRatingOpen(false)} />
    </div>
  )
}
