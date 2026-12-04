import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, LocateFixed } from 'lucide-react'
import type { DisciplineId } from '@/domain/types'
import { DISCIPLINES, disciplineById, skillById } from '@/domain/catalog'
import { worldOf, worldState } from '@/domain/world'
import { useIsAdmin, useMe } from '@/data/hooks'
import { performerOf } from '@/theme/cast'
import { useWearing } from '@/theme/useTheme'
import { SkillSheet } from '@/features/tree/SkillSheet'
import { lockScroll } from '@/ui/scrollLock'
import type { WorldHandle } from '@/visual/world/World3D'
import { cx, dvar } from '@/lib/format'

const World3D = lazy(() => import('@/visual/world/World3D'))

/**
 * A discipline as a world to go through (the owner's brief for the skill tree, 2026-12-04). A prototype, for the
 * owner alone to judge: the look, and how it runs on a phone. Everything it shows is worked out from the skill tree
 * (`src/domain/world.ts`); touching a stone opens the same sheet the tree opens, so nothing that can be done there
 * is missing here. Athletes still have the tree.
 */
export default function WorldPage() {
  const admin = useIsAdmin()
  const me = useMe()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const asked = params.get('d') as DisciplineId | null
  const [discipline, setDiscipline] = useState<DisciplineId>(DISCIPLINES.some((d) => d.id === asked) ? asked! : me.aura.peak?.discipline ?? 'handstand')
  const [open, setOpen] = useState<string | null>(null)
  const handle = useRef<WorldHandle | null>(null)
  const worn = useWearing()
  useEffect(() => lockScroll(), [])
  // The address says which world is open (not for someone being sent back to the tree).
  useEffect(() => { if (admin && params.get('d') !== discipline) setParams({ d: discipline }, { replace: true }) }, [admin, discipline, params, setParams])

  const world = worldOf(discipline)
  const state = useMemo(() => worldState(world, me.statuses, me.athlete.goals), [world, me.statuses, me.athlete.goals])
  const hero = useMemo(() => performerOf(worn), [worn])
  if (!admin) return <Navigate to="/tree" replace />

  const rating = me.ratings[discipline].rating
  const goTo = (id: string) => { const s = skillById[id]; if (s && s.discipline !== discipline) setDiscipline(s.discipline); handle.current?.lookAt(id); setOpen(id) }
  return (
    <div className="fixed inset-0 z-20 bg-black text-white" data-world-page>
      <Suspense fallback={null}>
        <World3D key={discipline} discipline={discipline} state={state} statuses={me.statuses} hero={hero} glow={worn.form.colour} onOpen={setOpen} handle={handle} />
      </Suspense>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />
      <header className="safe-top pointer-events-none absolute inset-x-0 top-0">
        <div className="flex items-center gap-3 px-4 pt-3">
          <button aria-label="Back to the skill tree" onClick={() => navigate('/tree')} className="pressable pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md"><ArrowLeft size={17} /></button>
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.mastered} of {world.spots.length} reached · prototype</div>
            <div className="display truncate text-[22px] leading-tight">{disciplineById[discipline].name}</div>
          </div>
          <div className="display num text-[30px] leading-none" style={{ color: dvar(discipline) }}>{rating || '—'}</div>
        </div>
        <div className="no-scrollbar pointer-events-auto mt-2.5 flex gap-1.5 overflow-x-auto px-4 pb-1">
          {DISCIPLINES.map((d) => (
            <button key={d.id} onClick={() => setDiscipline(d.id)} data-world-tab={d.id} className={cx('pressable shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium backdrop-blur-md', d.id === discipline ? 'border-transparent text-black' : 'border-white/15 bg-black/30 text-white/80')} style={d.id === discipline ? { background: dvar(d.id) } : undefined}>{d.short}</button>
          ))}
        </div>
      </header>

      {/* On the horizon: the next one or two places to go. */}
      <div className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pt-10 pb-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.horizon.length ? 'On your horizon' : 'Everything here is reached'}</span>
          <button onClick={() => handle.current?.lookAt(state.here)} className="pressable pointer-events-auto flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 text-[11.5px] backdrop-blur-md" data-world-here><LocateFixed size={13} />Where I am</button>
        </div>
        <div className="flex gap-2">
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
    </div>
  )
}
