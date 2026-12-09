import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import type { DisciplineId } from '@/domain/types'
import { DISCIPLINES } from '@/domain/catalog'
import { GOALS } from '@/domain/goals'
import { MAX_FOCUS, PERSONAL_WEEKS, canPlan } from '@/domain/training'
import { planIn, useMe } from '@/data/hooks'
import { useStore } from '@/data/store'
import { GoalCards } from '@/features/journey/GoalCards'
import { Eyebrow } from '@/ui/primitives'
import { cx, dvar } from '@/lib/format'

const PER_WEEK = [2, 3, 4]

/**
 * A course of one's own, about to be built (the owner's request, 2026-12-09): the athlete has seen in the skill tree
 * how far they are, and says here what they want to be able to do and what to work on next. Two questions, one at a
 * time, and then their ten weeks. After finishing them it is asked again, for the next ten.
 */
export default function PlanStart() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const me = useMe()
  const course = useStore((s) => s.courses.find((c) => c.id === courseId))
  const enrollments = useStore((s) => s.enrollments)
  const updateMe = useStore((s) => s.updateMe)
  const startPlan = useStore((s) => s.startPlan)
  const before = courseId ? planIn(enrollments, courseId, me.athlete.id) : undefined
  const [step, setStep] = useState<'goals' | 'focus'>('goals')
  // What they worked on last time, else what they said they care about most.
  const [focus, setFocus] = useState<DisciplineId[]>(() => (before?.focus.length ? before.focus : me.athlete.interests ?? []).slice(0, MAX_FOCUS))

  const enrolled = enrollments.some((e) => e.courseId === courseId && e.athleteId === me.athlete.id)
  if (!course?.personal || !enrolled) return <Navigate to={course ? `/train/course/${course.id}` : '/train'} replace />

  const goals = me.athlete.goals
  // The goals on offer, and any they set themselves in the skill tree; not what they can already do.
  const offered = [...new Set([...goals, ...GOALS])].filter((g) => goals.includes(g) || me.statuses[g]?.state !== 'mastered')
  const perWeek = Math.max(PER_WEEK[0], Math.min(PER_WEEK[PER_WEEK.length - 1], me.athlete.weeklyTarget || 3))
  const toggle = (d: DisciplineId) => setFocus((was) => (was.includes(d) ? was.filter((x) => x !== d) : was.length >= MAX_FOCUS ? was : [...was, d]))
  const build = () => { startPlan(course.id, focus); navigate(`/train/course/${course.id}`, { replace: true }) }

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[560px] px-5 pb-32" data-plan-start={step}>
      <div className="page-glow" />
      <div className="relative z-10 pt-[max(env(safe-area-inset-top),20px)]">
        <div className="flex items-center gap-3 pt-3">
          <button aria-label="Back" onClick={() => (step === 'focus' ? setStep('goals') : navigate(`/train/course/${course.id}`))} className="pressable -ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:text-ink"><ArrowLeft size={18} /></button>
          <Eyebrow className="min-w-0 flex-1 truncate">{course.title} · {step === 'goals' ? '1 of 2' : '2 of 2'}</Eyebrow>
        </div>

        {step === 'goals' ? (
          <div className="rise mt-6">
            <h1 className="display text-[34px] leading-[1.04]">What do you want to be able to do?</h1>
            <p className="mt-2 mb-5 text-[14px] text-ink-2">Turn a card to see it. Choose up to three.</p>
            <GoalCards options={offered} value={goals} onChange={(g) => updateMe({ goals: g })} />
          </div>
        ) : (
          <div className="rise mt-6">
            <h1 className="display text-[34px] leading-[1.04]">What do you want to work on next?</h1>
            <p className="mt-2 mb-5 text-[14px] text-ink-2">Choose one or two. They take turns, week by week.</p>
            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Areas to focus on">
              {DISCIPLINES.map((d) => {
                const on = focus.includes(d.id)
                return (
                  <button key={d.id} aria-pressed={on} data-focus={d.id} onClick={() => toggle(d.id)} disabled={!on && focus.length >= MAX_FOCUS} className={cx('pressable card flex items-center gap-3 p-4 text-left transition-opacity disabled:opacity-45', on && 'border-ink')}>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dvar(d.id) }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-medium">{d.name}</span>
                      <span className="num block text-[11.5px] text-ink-3">{me.ratings[d.id].rating ? `Rating ${me.ratings[d.id].rating}` : 'Not rated yet'}</span>
                    </span>
                    {on && <Check size={16} strokeWidth={2.6} />}
                  </button>
                )
              })}
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="text-[13.5px] text-ink-2">Sessions a week</span>
              <div className="inline-flex rounded-(--r-pill) border border-line bg-surface p-1" role="radiogroup" aria-label="Sessions a week">
                {PER_WEEK.map((n) => (
                  <button key={n} role="radio" aria-checked={perWeek === n} data-per-week={n} onClick={() => updateMe({ weeklyTarget: n })} className={cx('num h-9 min-w-11 rounded-(--r-pill) px-3 text-[13.5px] font-medium', perWeek === n ? 'bg-ink text-bg' : 'text-ink-2')}>{n}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="glass safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line">
        <div className="mx-auto max-w-[560px] px-5 py-3.5">
          {step === 'goals'
            ? <button className="btn btn-primary btn-lg w-full" data-plan-next disabled={goals.length === 0} onClick={() => setStep('focus')}>Next <ArrowRight size={17} /></button>
            : <button className="btn btn-primary btn-lg w-full" data-plan-build disabled={!canPlan(goals, focus)} onClick={build}>Build my {PERSONAL_WEEKS} weeks <ArrowRight size={17} /></button>}
        </div>
      </div>
    </div>
  )
}
