import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Check, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import type { Skill } from '@/domain/types'
import { disciplineById, exerciseById, formatValue, skillById } from '@/domain/catalog'
import { useMe, useNow } from '@/data/hooks'
import { useStore } from '@/data/store'
import { useHasDemo } from '@/features/library/DemoSlot'
import { StageScreen, useBurst } from '@/features/library/StageScreen'
import { Eyebrow, Stepper } from '@/ui/primitives'
import { tick } from '@/lib/sound'
import { dvar } from '@/lib/format'

/**
 * A skill, attempted now (the owner's request, 2026-12-02). From the skill
 * tree: the movement fills the screen, the athlete does it, a hold against the
 * clock, a set by its count, and records what they did. Reaching the skill's
 * mark, the character activates, and the tree plays the level-up when they are
 * back on it; short of it, the attempt is kept if it is a new best and they
 * may go again.
 *
 * What is recorded is the same self-reported evidence as "Log an attempt",
 * with the same word that it met the standard. Nothing here changes how a
 * result is rated.
 */
export default function TryOut() {
  const { skillId } = useParams()
  const skill = skillId ? skillById[skillId] : undefined
  if (!skill) return <Navigate to="/tree" replace />
  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-[560px] flex-col bg-bg" data-try={skill.id}>
      <div className="page-glow" />
      <Attempt key={skill.id} skill={skill} />
    </div>
  )
}

function Attempt({ skill }: { skill: Skill }) {
  const me = useMe()
  const navigate = useNavigate()
  const addEvidence = useStore((s) => s.addEvidence)
  const queueAscent = useStore((s) => s.queueAscent)
  const sound = useStore((s) => s.settings.sound)
  const ex = exerciseById[skill.exerciseId]
  const status = me.statuses[skill.id]
  const color = dvar(skill.discipline)
  const hold = ex.metric === 'hold'
  const best = status.best
  const goal = skill.threshold
  const staged = useHasDemo(ex.id)

  // ready: nothing done yet · stopped: a time to confirm (a set is always this) · missed: recorded, short of the mark.
  const [phase, setPhase] = useState<'ready' | 'stopped' | 'missed'>(hold ? 'ready' : 'stopped')
  const [value, setValue] = useState(hold ? 0 : goal)
  const [attested, setAttested] = useState(false)
  const [kept, setKept] = useState(false)
  const [timerStart, setTimerStart] = useState<number | null>(null)
  const [watching, setWatching] = useState(false)
  const { count: bursts, bursting, burst } = useBurst(setWatching)

  const now = useNow(200, timerStart !== null)
  const elapsed = timerStart ? Math.max(0, Math.floor((now - timerStart) / 1000)) : 0
  useEffect(() => {
    if (timerStart && elapsed === goal && sound) tick()
  }, [elapsed, timerStart, goal, sound])

  const startTimer = () => { setTimerStart(Date.now()); setWatching(true) }
  const stopTimer = () => { setValue(Math.max(1, elapsed)); setTimerStart(null); setPhase('stopped'); setWatching(false) }
  const again = () => { setPhase(hold ? 'ready' : 'stopped'); setValue(hold ? 0 : goal); setAttested(false); setKept(false); setTimerStart(null) }
  const toTree = (sheet = false) => navigate(`/tree?d=${skill.discipline}${sheet ? `&s=${skill.id}` : ''}`, { replace: true })

  /** Put the attempt on record where it is a new best. Says whether it was. */
  const keep = () => {
    if (value <= best) return false
    addEvidence({ exerciseId: ex.id, value, source: 'manual' })
    return true
  }
  const record = () => {
    if (value < goal) { setKept(keep()); setPhase('missed'); return }
    // Reached: the character activates first, then the tree plays the level-up.
    const finish = () => {
      const waiting = useStore.getState().ascents?.length ?? 0
      keep()
      // Reached again, or already implied by a harder skill: no new milestone, so the level-up is played for this one.
      if ((useStore.getState().ascents?.length ?? 0) === waiting) queueAscent(skill.id)
      toTree()
    }
    if (staged) burst(finish)
    else finish()
  }

  const amount = (v: number) => formatValue(ex, v, true)
  const round = 'pressable flex h-12 w-12 items-center justify-center rounded-full border border-line bg-(--stage)/55 backdrop-blur-md disabled:opacity-30'

  const top = (
    <header className="safe-top px-5 pt-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1.5">
          <Eyebrow className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />Try it now · {disciplineById[skill.discipline].short}</Eyebrow>
          <h1 className="display mt-1.5 text-[30px] leading-[1.04]">{skill.name}</h1>
          <p className="mt-1.5 text-[13px] text-ink-2" data-try-goal>
            Yours at <span className="font-medium text-ink">{amount(goal)}{hold ? ' hold' : ''}</span>{best > 0 && <> · best {formatValue(ex, best)}</>}
          </p>
        </div>
        <button onClick={() => toTree(true)} aria-label="Back to the skill" className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-(--stage)/50 text-ink-2 backdrop-blur-md">
          <X size={18} />
        </button>
      </div>
    </header>
  )

  const clockFace = (seconds: number, big = false) => (
    <div className="flex flex-col items-center">
      <div className={`display num leading-none ${big ? 'text-[84px]' : 'text-[72px]'}`}>{seconds}<span className="ml-1 font-sans text-[18px] text-ink-3">s</span></div>
      <div className="mt-2.5 h-1 w-44 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full transition-all duration-200" style={{ width: `${Math.min(1, seconds / goal) * 100}%`, background: color }} /></div>
    </div>
  )

  const stop = <button className="btn btn-accent btn-lg w-full" data-try-stop onClick={stopTimer}><Pause size={16} fill="currentColor" /> Stop at {elapsed}s</button>

  const bottom = (
    <div className="safe-bottom px-5 pb-5" data-try-phase={timerStart ? 'running' : phase}>
      {phase === 'missed' ? (
        <div className="text-center">
          <div className="display num text-[44px] leading-none">{formatValue(ex, value)}<span className="ml-2 font-sans text-[15px] text-ink-3">of {formatValue(ex, goal)}</span></div>
          <p className="mt-2.5 text-[13.5px] text-ink-2">Not there yet. {kept ? 'A new best, and it is on record.' : best > 0 ? `Your best stays ${formatValue(ex, best)}.` : ''}</p>
          <button className="btn btn-primary btn-lg mt-5 w-full" data-try-again onClick={again}><RotateCcw size={16} /> Try again</button>
          <button className="mt-3 h-9 text-[13px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4" onClick={() => toTree()}>Back to the skill tree</button>
        </div>
      ) : timerStart ? (
        <>
          <div className="mb-4">{clockFace(elapsed, true)}</div>
          {stop}
        </>
      ) : phase === 'ready' ? (
        <>
          <div className="mb-4">{clockFace(0)}</div>
          <button className="btn btn-primary btn-lg w-full" data-try-start onClick={startTimer}><Play size={15} fill="currentColor" /> Start the clock</button>
          <button className="mx-auto mt-3 block h-9 text-[13px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4" onClick={() => { setValue(goal); setPhase('stopped') }}>Enter a time instead</button>
        </>
      ) : (
        <>
          <div className="flex flex-col items-center">
            {hold ? (
              <div className="flex items-center gap-5">
                <button className={round} onClick={() => setValue(Math.max(1, value - 1))} aria-label="Less time"><Minus size={18} /></button>
                <span className="display num min-w-[110px] text-center text-[60px] leading-none">{value}<span className="ml-1 font-sans text-[16px] text-ink-3">s</span></span>
                <button className={round} onClick={() => setValue(value + 1)} aria-label="More time"><Plus size={18} /></button>
              </div>
            ) : (
              <Stepper value={value} onChange={setValue} min={1} max={999} size="lg" suffix={ex.perSide ? '/side' : ''} />
            )}
            <div className="mt-1.5 text-[12px] text-ink-3">{hold ? 'Seconds held in one attempt' : 'Reps in one unbroken set'}</div>
          </div>
          {ex.standard && (
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-(--stage)/55 p-3.5 backdrop-blur-md">
              <input type="checkbox" data-try-standard checked={attested} onChange={(e) => setAttested(e.target.checked)} className="mt-0.5 h-[18px] w-[18px] accent-[var(--text)]" />
              <span className="text-[12.5px] leading-snug text-ink-2"><span className="font-medium text-ink">It met the standard.</span> {ex.standard}</span>
            </label>
          )}
          <button className="btn btn-primary btn-lg mt-4 w-full" data-try-record disabled={bursting || (!!ex.standard && !attested)} onClick={record}>
            <Check size={17} strokeWidth={2.6} /> Record {amount(value)}
          </button>
          {hold && <button className="mx-auto mt-3 block h-9 text-[13px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4" onClick={again}>Time it again</button>}
        </>
      )}
    </div>
  )

  if (staged)
    return (
      <StageScreen
        exerciseId={ex.id} focus={watching} onFocus={setWatching} burst={bursts}
        top={top} bottom={bottom}
        miniTop={
          <div className="safe-top px-5 pt-4">
            <Eyebrow className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />Try it now</Eyebrow>
            <div className="display mt-1 text-[24px] leading-tight">{skill.name}</div>
            <div className="num mt-0.5 text-[12px] text-ink-2">Yours at {amount(goal)}</div>
          </div>
        }
        miniBottom={
          <div className="safe-bottom px-5 pb-4">
            {timerStart ? <><div className="mb-3">{clockFace(elapsed, true)}</div>{stop}</> : null}
          </div>
        }
      />
    )
  // No approved demonstration for this movement: the same attempt, plainly.
  return (
    <>
      {top}
      <div className="min-h-0 flex-1" />
      {bottom}
    </>
  )
}
