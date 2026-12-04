import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, Check, Flag, Lock, ScanSearch } from 'lucide-react'
import { disciplineById, exerciseById, skillById } from '@/domain/catalog'
import { BANDS } from '@/domain/scoring/config'
import { worldOf, worldState } from '@/domain/world'
import { useIsAdmin, useMe } from '@/data/hooks'
import { useStore } from '@/data/store'
import { performerOf } from '@/theme/cast'
import { PlaceContext, useWearing } from '@/theme/useTheme'
import { SkillSheet } from '@/features/tree/SkillSheet'
import { lockScroll } from '@/ui/scrollLock'
import type { PeakHandle } from '@/visual/world2/World2'
import { cx, dvar } from '@/lib/format'

const World2 = lazy(() => import('@/visual/world2/World2'))
const TryOut = lazy(() => import('@/features/tree/TryOut'))

/**
 * Handstand World 2.0: a design exploration for the owner alone (his second brief for the skill tree, 2026-12-04).
 * Nothing an athlete has is changed by it: the tree, the first world (`/world`) and every exercise screen are as they
 * were. It shows a direction to be judged: the same skills, from the same data, as places on one mountain; choosing
 * one in the world itself; and going into its exercise without leaving the world.
 */
export default function LabWorld() {
  const admin = useIsAdmin()
  const me = useMe()
  const navigate = useNavigate()
  const toggleGoal = useStore((s) => s.toggleGoal)
  const discipline = 'handstand' as const
  const [chosen, setChosen] = useState<string | null>(null)
  const [details, setDetails] = useState<string | null>(null)
  /** Going in: the camera is on its way to the terrace, then light takes the screen from where the terrace is. */
  const [entering, setEntering] = useState<{ id: string; x: number; y: number; lit: boolean } | null>(null)
  const handle = useRef<PeakHandle | null>(null)
  const worn = useWearing()
  useEffect(() => lockScroll(), [])

  const world = worldOf(discipline)
  const state = useMemo(() => worldState(world, me.statuses, me.athlete.goals), [world, me.statuses, me.athlete.goals])
  const hero = useMemo(() => performerOf(worn), [worn])
  if (!admin) return <Navigate to="/tree" replace />

  const skill = chosen ? skillById[chosen] : null
  const st = chosen ? me.statuses[chosen] : null
  const where = chosen ? state.states[chosen] : null
  const isGoal = !!chosen && me.athlete.goals.includes(chosen)
  const island = chosen ? world.islands.find((i) => i.spots.includes(chosen)) : null
  const needs = skill ? skill.requires.filter((r) => me.statuses[r]?.state !== 'mastered').map((r) => skillById[r]) : []

  const begin = async () => {
    if (!chosen) return
    const id = chosen
    setEntering({ id, x: 0, y: 0, lit: false })
    await handle.current?.arrive(id)
    const at = handle.current?.place(id) ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    setEntering({ id, x: at.x, y: at.y, lit: true })
    window.setTimeout(() => navigate(`/lab/try/${id}`), 620)
  }

  return (
    <div className="fixed inset-0 z-20 bg-black text-white" data-lab-world>
      <Suspense fallback={null}>
        <World2 discipline={discipline} state={state} statuses={me.statuses} hero={hero} glow={worn.form.colour} chosen={chosen} onChoose={(id) => { if (!entering) setChosen(id) }} handle={handle} />
      </Suspense>

      <div className={cx('pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent transition-opacity duration-500', entering && 'opacity-0')} />
      <header className={cx('safe-top pointer-events-none absolute inset-x-0 top-0 transition-opacity duration-500', entering && 'opacity-0')}>
        <div className="flex items-center gap-3 px-4 pt-3">
          <button aria-label="Back to the skill tree" onClick={() => navigate('/tree')} className="pressable pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md"><ArrowLeft size={17} /></button>
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.mastered} of {world.spots.length} reached · design exploration</div>
            <div className="display truncate text-[22px] leading-tight">{disciplineById[discipline].name}</div>
          </div>
          <button aria-label="See the whole mountain" title="See the whole mountain" onClick={() => { setChosen(null); handle.current?.standBack() }} className="pressable pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md" data-stand-back><ScanSearch size={17} /></button>
          <div className="display num text-[30px] leading-none" style={{ color: dvar(discipline) }}>{me.ratings[discipline].rating || '—'}</div>
        </div>
      </header>

      <div className={cx('safe-bottom pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pt-12 pb-4 transition-all duration-500', entering && 'translate-y-8 opacity-0')}>
        {!skill ? (
          <>
            <div className="mb-2 font-mono text-[10px] tracking-[0.16em] text-white/65 uppercase">{state.horizon.length ? 'On your horizon' : 'Everything here is reached'}</div>
            <div className="flex gap-2">
              {state.horizon.map((id) => {
                const s = skillById[id]
                return (
                  <button key={id} onClick={() => { handle.current?.lookAt(id); setChosen(id) }} data-horizon={id} className="pressable pointer-events-auto min-w-0 flex-1 overflow-hidden rounded-2xl border border-white/15 bg-black/45 p-3 text-left backdrop-blur-xl">
                    <div className="display truncate text-[17px] leading-tight">{s.label[0]}</div>
                    <div className="mt-0.5 truncate font-mono text-[10px] tracking-[0.06em] text-white/60">{s.label[1]}{state.path.has(id) ? ' · on your way' : ''}</div>
                    <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${Math.round((me.statuses[id]?.progress ?? 0) * 100)}%`, background: dvar(discipline) }} /></div>
                  </button>
                )
              })}
            </div>
            <p className="mt-2.5 text-center text-[11px] text-white/45">Drag to go round the mountain and up it · pinch or double-tap to come closer · touch a place</p>
          </>
        ) : (
          // A place chosen: what it is and what can be done there, in the world, without leaving it.
          <div className="pointer-events-auto overflow-hidden rounded-[22px] border border-white/15 bg-black/55 p-4 backdrop-blur-xl" data-arrival={skill.id}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[10px] tracking-[0.14em] text-white/60 uppercase">{island?.name} · {BANDS.find((b) => b.id === skill.band)?.label}</div>
                <div className="display mt-0.5 text-[24px] leading-[1.05]">{skill.name}</div>
              </div>
              <span className={cx('mt-1 flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] uppercase', where === 'mastered' ? 'border-transparent text-black' : 'border-white/20 text-white/75')} style={where === 'mastered' ? { background: dvar(discipline) } : undefined}>
                {where === 'mastered' ? <><Check size={11} />Reached</> : where === 'available' ? `${Math.round((st?.progress ?? 0) * 100)}%` : <><Lock size={11} />Not yet</>}
              </span>
            </div>
            <p className="mt-2 text-[12.5px] leading-snug text-white/70">
              {where === 'locked' || where === 'far'
                ? `The way here opens after ${needs.map((s) => s.name).join(' and ')}.`
                : `${exerciseById[skill.exerciseId]?.name ?? skill.name}: ${skill.label[1]}${st && st.best > 0 && where !== 'mastered' ? `, your best so far ${st.best}` : ''}.`}
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              {(where === 'mastered' || where === 'available') && (
                <button onClick={begin} className="btn btn-primary flex-1" data-begin>{where === 'mastered' ? 'Go there again' : 'Go there'} <ArrowRight size={16} /></button>
              )}
              {where !== 'mastered' && (
                <button onClick={() => toggleGoal(skill.id)} aria-pressed={isGoal} data-destination className={cx('btn flex-1', isGoal ? 'btn-outline' : where === 'available' ? 'btn-outline' : 'btn-primary')}><Flag size={15} />{isGoal ? 'Your destination' : 'Make it my destination'}</button>
              )}
              <button onClick={() => setDetails(skill.id)} className="btn btn-quiet shrink-0 px-3 text-white/80" data-details>Details</button>
            </div>
          </div>
        )}
      </div>

      {/* Going in: light opens from the terrace and takes the screen; the exercise begins behind it. */}
      {entering?.lit && (
        <div
          className="pointer-events-none absolute inset-0 z-30" data-entering
          style={{ background: `radial-gradient(circle at ${entering.x}px ${entering.y}px, #fff 0%, ${'var(--d-handstand)'} 22%, rgba(0,0,0,0) 60%)`, animation: 'world-enter 0.62s cubic-bezier(0.5, 0, 0.9, 0.4) forwards', transformOrigin: `${entering.x}px ${entering.y}px` }}
        />
      )}
      <style>{'@keyframes world-enter { from { opacity: 0; transform: scale(0.2); } 55% { opacity: 1; } to { opacity: 1; transform: scale(9); } }'}</style>

      <SkillSheet skillId={details} onClose={() => setDetails(null)} onOpenSkill={(id) => { setDetails(null); setChosen(id); handle.current?.lookAt(id) }} />
    </div>
  )
}

/**
 * The exercise, arrived at from the world: the same screen as *Try it now*, shown on a terrace of the world instead of
 * in the athlete's own place, and uncovered by the light that covered the world. For the owner's exploration only.
 */
export function LabTry() {
  const admin = useIsAdmin()
  const { skillId } = useParams()
  const [lit, setLit] = useState(true)
  useEffect(() => { const t = window.setTimeout(() => setLit(false), 900); return () => window.clearTimeout(t) }, [])
  if (!admin) return <Navigate to="/tree" replace />
  return (
    <PlaceContext value="sky-terrace">
      <Suspense fallback={null}><TryOut key={skillId} /></Suspense>
      <div className={cx('pointer-events-none fixed inset-0 z-[60] transition-opacity duration-[900ms] ease-out', lit ? 'opacity-100' : 'opacity-0')} style={{ background: 'radial-gradient(circle at 50% 45%, #fff 0%, var(--d-handstand) 45%, #1a1230 100%)' }} data-arrived />
    </PlaceContext>
  )
}
