/**
 * One athlete in the hub (the fifth brief, §3): their development, in groups by how each thing is known. Measured
 * first, then their own word, then estimates, then research (only where they said which account is theirs), then
 * what was noted about them. A coach reads: no control here changes the athlete's training or results, and where
 * they train is not shown.
 */
import { Children, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react'
import type { Evidence, EvidenceTier, ResultTier } from '@/domain/types'
import { disciplineById, exerciseById, formatValue } from '@/domain/catalog'
import { StatusTag, TierTag } from '@/ui/primitives'
import { cx, dvar } from '@/lib/format'
import { useSnapshot } from '../data/useHubData'
import { useHub } from '../data/hubStore'
import { useResearchData } from '../data/researchData'
import { live, type InsightData } from '../model/items'
import { athleteView, type AthleteView, type CourseLine } from '../model/athlete'
import { BASIS, show, type Basis, type Ref } from '../model/types'
import { shortDay } from '../model/time'
import { BasisTag, Button, Columns, Empty, How, Lines, Page, Panel, Pill } from '../ui'
import { StatePill, lastWords } from './Athletes'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** A group of panels that are known the same way, with the way said above them. */
function Group({ basis, title, line, children, one }: { basis: Basis; title: string; line?: string; children: ReactNode; /** One panel: it takes the whole width. */ one?: boolean }) {
  return (
    <section data-basis-group={basis} aria-label={title}>
      <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-[16px] font-medium" data-group-title>{title}</h2>
        <BasisTag basis={basis} />
        <span className="text-[12px] text-ink-3">{line ?? BASIS[basis].line}</span>
      </div>
      {/* Two columns that each take the height of what is in them: a short panel never stands as tall as a long one. */}
      <div className={cx(!one && 'lg:columns-2 lg:gap-5')}>{Children.toArray(children).map((c, i) => <div key={i} className="mb-4 break-inside-avoid lg:mb-5">{c}</div>)}</div>
    </section>
  )
}

/** A list that shows its newest few and the rest on a touch. */
function Capped<T>({ items, limit = 10, render, id }: { items: T[]; limit?: number; render: (item: T, i: number) => ReactNode; id: string }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, limit)
  return (
    <div data-list={id} data-total={items.length}>
      <ul className="divide-y divide-line/60">{shown.map((item, i) => <li key={i} className="py-2.5 first:pt-0 last:pb-0">{render(item, i)}</li>)}</ul>
      {items.length > limit && <button data-show-all={id} onClick={() => setAll(!all)} className="pressable mt-2.5 text-[12.5px] text-ink-2 underline decoration-line-strong underline-offset-4">{all ? 'Show fewer' : `Show all ${items.length}`}</button>}
    </div>
  )
}

function ResultLine({ e }: { e: Evidence }) {
  const ex = exerciseById[e.exerciseId]
  return (
    <div className="flex items-center justify-between gap-3 text-[13px]" data-result={e.tier}>
      <span className="min-w-0"><span className="block truncate">{ex?.name ?? e.exerciseId}</span><span className="block text-[11.5px] text-ink-3">{day(e.date)} · {e.source === 'assessment' ? 'Assessment' : e.source === 'workout' ? 'In a session' : e.source === 'onboarding' ? 'Welcome questions' : 'Logged attempt'}</span></span>
      <span className="flex shrink-0 items-center gap-2"><span className="font-medium" style={{ fontVariantNumeric: 'tabular-nums' }}>{ex ? formatValue(ex, e.value) : e.value}</span><TierTag tier={e.tier} compact /></span>
    </div>
  )
}

/** Results of some tiers, each tier under its own name: never added together. */
function ResultsByTier({ view, tiers, id }: { view: AthleteView; tiers: EvidenceTier[]; id: string }) {
  const any = tiers.some((t) => view.results[t].length)
  if (!any) return <p className="text-[12.5px] text-ink-3" data-none={id}>None.</p>
  return (
    <div className="space-y-4">
      {tiers.filter((t) => view.results[t].length).map((t) => (
        <div key={t} data-tier-list={t}>
          <div className="mb-1.5 flex items-center gap-2"><TierTag tier={t} /><span className="text-[12px] text-ink-3" data-tier-count>{view.results[t].length}</span></div>
          <Capped id={`${id}-${t}`} items={view.results[t]} limit={6} render={(e) => <ResultLine e={e} />} />
        </div>
      ))}
    </div>
  )
}

function CourseRow({ c }: { c: CourseLine }) {
  const whole = c.personal ? c.total : c.planned ?? 0
  const pct = whole > 0 ? Math.round((100 * c.done) / whole) : null
  return (
    <div data-course-line={c.course.id}>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="min-w-0 truncate">{c.course.title}{c.enrollment.status !== 'active' && <span className="text-ink-3"> · {c.enrollment.status}</span>}</span>
        <span className="shrink-0 font-medium" style={{ fontVariantNumeric: 'tabular-nums' }} data-course-done>{whole > 0 ? `${c.done} of ${whole}` : '–'}</span>
      </div>
      <div className="mt-1 h-[8px] rounded-full bg-surface-3">{pct !== null && pct > 0 && <span className="block h-full rounded-full" style={{ width: `${Math.max(pct, 1.5)}%`, background: '#338ced' }} />}</div>
      <p className="mt-1 text-[11.5px] text-ink-3">
        {c.personal
          ? c.plan ? `A course of their own: sessions done of the ones it holds for them (round ${c.plan.round}). It has no calendar.` : 'A course of their own. They have not stated their goals yet, so it holds no sessions for them.'
          : whole > 0 ? `Sessions done of the ones whose day has come since they joined on ${shortDay(new Date(c.enrollment.joinedAt))}. The course holds ${c.total} in all.` : `No session’s day has come yet since they joined. The course holds ${c.total} in all.`}
      </p>
    </div>
  )
}

const RESULT_TIERS: ResultTier[] = ['self', 'observed', 'coach']

export default function AthletePage() {
  const { athleteId } = useParams()
  const navigate = useNavigate()
  const snap = useSnapshot()
  const athlete = snap.athletes.find((a) => a.id === athleteId)
  const view = useMemo(() => (athlete ? athleteView(snap, athlete) : null), [snap, athlete])

  // Research: asked for once, and read only for the link consent allows.
  const research = useResearchData()
  useEffect(() => { if (research.status === 'idle') void research.load(snap.sample) }, [research, snap.sample])
  const responses = useMemo(() => {
    if (!athlete) return []
    const mine = new Set(research.contacts.filter((c) => c.athlete_id === athlete.id).map((c) => c.participant_id))
    return research.responses.filter((r) => mine.has(r.participant_id))
  }, [research.contacts, research.responses, athlete])

  const items = useHub((s) => s.items), create = useHub((s) => s.create)
  const notes = useMemo(() => live(items).filter((i) => i.kind === 'insight' && ((i.data as InsightData).refs ?? []).some((r) => r.type === 'athlete' && r.id === athleteId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [items, athleteId])

  if (!athlete || !view) {
    return <Page eyebrow="Athletes" title="Athlete not found"><Empty title="This athlete is not on this device" action={<Button onClick={() => navigate('/hub/athletes')} id="back-to-athletes">All athletes</Button>}>They may have left your courses, or the link is from another account.</Empty></Page>
  }

  const addNote = () => {
    const ref: Ref = { type: 'athlete', id: athlete.id, label: athlete.name, at: new Date().toISOString() }
    const id = create('insight', { title: `Note about ${athlete.name}`, data: { basis: 'hypothesis', source: 'own', refs: [ref] } satisfies InsightData }, `Note made from ${athlete.name}’s page`)
    navigate(`/hub/item/${id}`)
  }

  const seen = (['observed', 'coach', 'video'] as const).reduce((n, t) => n + view.results[t].length, 0)
  const reachedSeen = view.reached.filter((s) => s.tier !== 'self' && s.tier !== 'estimated'), reachedOwn = view.reached.filter((s) => s.tier === 'self')
  const rated = view.ratings.filter((r) => r.rating > 0)
  const ownPlans = view.courseLines.filter((c) => c.personal && c.plan)
  const weekLabel = (d: Date) => shortDay(d)

  return (
    <Page
      eyebrow={<button onClick={() => navigate('/hub/athletes')} data-back className="pressable inline-flex items-center gap-1 uppercase hover:text-ink"><ArrowLeft size={12} />Athletes</button>}
      title={<span data-athlete-title>{athlete.name}</span>}
      lead={<span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <StatePill state={view.state} />
        <span data-head-last>Last session: {lastWords(view).toLowerCase()}</span>
        <span>Joined {day(athlete.joinedAt)}</span>
        <span data-head-courses>{view.courses.length ? view.courses.map((c) => c.title).join(', ') : 'In no course'}</span>
      </span>}
    >
      {/* ── Measured ── */}
      <Group basis="measured" title="Measured" line="Counted from what the app stored, or seen by a coach.">
        <Panel id="weeks" title="Sessions a week" right="12 weeks" how="Sessions this athlete finished in the app in each of the last 12 weeks. The last column is the week still running. Training that was not recorded in the app is not seen.">
          {view.last ? <Columns name="Sessions a week" points={view.weeks.map((w) => ({ label: weekLabel(w.range.from), value: w.sessions }))} partial height={170} /> : <p className="text-[12.5px] text-ink-3" data-none="weeks">No finished session yet.</p>}
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line/60 pt-3 text-[12px] text-ink-3">
            <span><b className="block text-[18px] font-medium text-ink" data-fig="s28">{view.last ? view.sessions28 : '–'}</b>in 4 weeks</span>
            <span><b className="block text-[18px] font-medium text-ink" data-fig="perweek">{show(view.perWeek, 'perWeek')}</b>a week, over 8 weeks</span>
            <span><b className="block text-[18px] font-medium text-ink" data-fig="total">{view.history.length}</b>in all</span>
          </div>
        </Panel>

        <Panel id="courses" title="Courses" how="For a written course: sessions done of the sessions whose day has come since the athlete joined. For a course of one’s own: sessions done of the sessions it holds for them; it has no calendar, so nothing in it is late.">
          {view.courseLines.length ? <div className="space-y-4">{view.courseLines.map((c) => <CourseRow key={c.enrollment.id} c={c} />)}</div> : <p className="text-[12.5px] text-ink-3" data-none="courses">In no course.</p>}
        </Panel>

        <Panel id="history" title="Training history" right={<span data-history-count>{view.history.length} sessions</span>} how="Every session finished in the app, newest first. That it was finished is measured. The effort (RPE) and the note are the athlete’s own words.">
          {view.history.length ? (
            <Capped id="history" items={view.history} render={(h) => (
              <div className="text-[13px]" data-session={h.source}>
                <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{h.title}</span><span className="shrink-0 text-[12px] text-ink-3">{day(h.at)}</span></div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-3"><span>{h.from}</span>{h.sets > 0 && <span>· {h.sets} sets done</span>}{h.rpe !== undefined && <span>· effort {h.rpe}/10 (their word)</span>}</div>
                {h.note && <p className="mt-1 text-[12px] text-ink-2">“{h.note}” <span className="text-ink-3">(their note)</span></p>}
              </div>
            )} />
          ) : <p className="text-[12.5px] text-ink-3" data-none="history">No finished session yet.</p>}
        </Panel>

        <Panel id="assessments" title="Assessments" how="Each assessment this athlete took part in. Results are counted by how each is known: on their own, observed by a coach, verified by a coach. The Aura is what that assessment alone gives. A retest is compared with its baseline; a difference is a difference, not a cause.">
          {view.assessments.length ? (
            <Capped id="assessments" limit={5} items={view.assessments} render={(a) => (
              <div className="text-[13px]" data-assessment={a.session.id}>
                <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{a.session.title}</span><span className="shrink-0 text-[12px] text-ink-3">{day(a.at)}</span></div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-3">
                  <Pill tone="quiet">{a.session.kind === 'retest' ? 'Retest' : 'Baseline'}</Pill>
                  <Pill tone={a.handedIn ? 'good' : 'quiet'}>{a.handedIn ? 'Handed in' : 'Not handed in'}</Pill>
                  {RESULT_TIERS.filter((t) => a.byTier[t]).map((t) => <span key={t} className="inline-flex items-center gap-1" data-assessment-tier={t}><TierTag tier={t} compact />{a.byTier[t]}</span>)}
                  {a.results === 0 && <span>No results</span>}
                </div>
                {a.aura !== null && <p className="mt-1 text-[12px] text-ink-2">Aura from this assessment: <b className="font-medium text-ink">{Math.round(a.aura)}</b>{a.baseline && a.change !== null && <span> · {a.change > 0 ? '+' : ''}{Math.round(a.change)} against “{a.baseline.title}”</span>}</p>}
              </div>
            )} />
          ) : <p className="text-[12.5px] text-ink-3" data-none="assessments">No assessment yet.</p>}
        </Panel>

        <Panel id="seen" title="Results a coach saw" right={<span data-seen-count>{seen}</span>} how="Results a coach observed, a coach verified against the written standard, or that were verified from video. The three are different and are listed apart.">
          <ResultsByTier view={view} tiers={['video', 'coach', 'observed']} id="seen" />
          {reachedSeen.length > 0 && <div className="mt-4 border-t border-line/60 pt-3"><div className="mb-1.5 text-[12px] text-ink-2">Skills reached with such a result</div><Capped id="skills-seen" limit={6} items={reachedSeen} render={(s) => <div className="flex items-center justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{s.name}</span><span className="flex shrink-0 items-center gap-2 text-[12px] text-ink-3">{day(s.at)}<TierTag tier={s.tier} compact /></span></div>} /></div>}
        </Panel>

        <Panel id="verified" title="Rating from verified results only" how="Each discipline’s rating worked out from coach- and video-verified results alone. A discipline with none shows nothing. The rating from every kind of result is under Self-reported.">
          {view.ratings.some((r) => r.verified > 0) ? (
            <div className="space-y-2.5">{view.ratings.filter((r) => r.verified > 0).map((r) => (
              <div key={r.discipline} data-verified-rating={r.discipline}>
                <div className="flex items-baseline justify-between text-[12.5px]"><span className="text-ink-2">{disciplineById[r.discipline].name}</span><span className="font-medium" style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(r.verified)}</span></div>
                <div className="mt-1 h-[8px] rounded-full bg-surface-3"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(r.verified / 10, 1.5))}%`, background: dvar(r.discipline) }} /></div>
              </div>
            ))}</div>
          ) : <p className="text-[12.5px] text-ink-3" data-none="verified">No coach- or video-verified result yet.</p>}
        </Panel>

        {view.feedback.length > 0 && (
          <Panel id="feedback" title="Feedback you wrote" right={`${view.feedback.length}`}>
            <Capped id="feedback" limit={4} items={view.feedback} render={(f) => <div className="text-[13px]"><p className="text-ink-2">{f.text}</p><span className="text-[11.5px] text-ink-3">{day(f.date)}</span></div>} />
          </Panel>
        )}
      </Group>

      {/* ── Self-reported ── */}
      <Group basis="self" title="Self-reported" line="The athlete’s own word: what they logged, stated or chose.">
        <Panel id="goals" title="Goals" how="The skills this athlete named as their goals. How far along each is comes from their results of every kind, estimates left out.">
          {view.goals.length ? (
            <div className="space-y-3">{view.goals.map((g) => (
              <div key={g.skillId} data-goal={g.skillId}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{g.name}</span><span className="shrink-0 text-[12px] text-ink-3">{g.state === 'mastered' ? 'Reached' : `${Math.round(100 * g.progress)}%`}</span></div>
                <div className="mt-1 h-[8px] rounded-full bg-surface-3">{g.progress > 0 && <span className="block h-full rounded-full" style={{ width: `${Math.max(100 * g.progress, 1.5)}%`, background: '#d28e05' }} />}</div>
              </div>
            ))}</div>
          ) : <p className="text-[12.5px] text-ink-3" data-none="goals">No goal stated.</p>}
        </Panel>

        <Panel id="ratings" title="Ratings, all results"
          how="Each discipline’s rating from all of this athlete’s results: self-reported, coach-observed and verified together, as the app shows it to them. Estimates are left out. The tag says what most of it rests on. The line is their Aura at the end of each of the last 12 weeks.">
          {rated.length ? (
            <>
              {view.aura !== null && <div className="mb-3 flex items-center justify-between gap-3 border-b border-line/60 pb-3"><span className="text-[13px] text-ink-2">Aura <b className="text-[18px] font-medium text-ink" data-fig="aura">{Math.round(view.aura)}</b></span><StatusTag status={view.auraStatus} /></div>}
              <div className="space-y-2.5">{rated.map((r) => (
                <div key={r.discipline} data-rating={r.discipline}>
                  <div className="flex items-baseline justify-between gap-3 text-[12.5px]"><span className="text-ink-2">{disciplineById[r.discipline].name}{r.provisional && <span className="text-ink-3"> · still forming</span>}</span><span className="flex items-center gap-2"><span className="text-[11px] text-ink-3">{Math.round(100 * r.share.self)}% their own word</span><span className="font-medium" style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(r.rating)}</span></span></div>
                  <div className="mt-1 h-[8px] rounded-full bg-surface-3"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(r.rating / 10, 1.5))}%`, background: dvar(r.discipline) }} /></div>
                </div>
              ))}</div>
              <div className="mt-4 border-t border-line/60 pt-3"><div className="mb-1 text-[12px] text-ink-2">Aura over 12 weeks</div><Lines name="Aura over 12 weeks" unit="points" height={150} labels={view.auraSeries.map((p) => weekLabel(p.range.from))} series={[{ id: 'aura', name: 'Aura', points: view.auraSeries.map((p) => p.aura) }]} /></div>
            </>
          ) : <p className="text-[12.5px] text-ink-3" data-none="ratings">Nothing rated yet.</p>}
        </Panel>

        <Panel id="own" title="Results they logged themselves" right={<span data-own-count>{view.results.self.length}</span>} how="Attempts and workout records the athlete entered, with nobody checking them against the standard.">
          <ResultsByTier view={view} tiers={['self']} id="own" />
          {reachedOwn.length > 0 && <div className="mt-4 border-t border-line/60 pt-3"><div className="mb-1.5 text-[12px] text-ink-2">Skills reached by their own word</div><Capped id="skills-own" limit={6} items={reachedOwn} render={(s) => <div className="flex items-center justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{s.name}</span><span className="flex shrink-0 items-center gap-2 text-[12px] text-ink-3">{day(s.at)}<TierTag tier={s.tier} compact /></span></div>} /></div>}
        </Panel>

        <Panel id="look" title="What they chose" how="The look is the athlete’s own choice in Personalize, and the plan is what they stated when a course of their own was built. Neither is ever an input to a rating.">
          <dl className="space-y-1.5 text-[13px]" data-look>
            {view.look ? ([['Theme', view.look.theme], ['Character', view.look.character], ['Form', view.look.form], ['Finish', view.look.finish]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-ink-3">{k}</dt><dd>{v}</dd></div>) : <p className="text-[12.5px] text-ink-3">No look chosen: they have the one the app starts with.</p>}
          </dl>
          {ownPlans.map((c) => (
            <div key={c.enrollment.id} className="mt-3 border-t border-line/60 pt-3 text-[13px]" data-plan={c.course.id}>
              <div className="text-[12px] text-ink-2">Their plan in “{c.course.title}”</div>
              <p className="mt-1 text-ink-2">{c.plan!.perWeek} sessions a week · focus: {c.plan!.focus.map((d) => disciplineById[d].name).join(', ') || 'none'}{c.plan!.goals.length > 0 && <> · goals as stated then: {c.plan!.goals.length}</>}</p>
              <p className="mt-0.5 text-[11.5px] text-ink-3">Stated {day(c.plan!.startedAt)}, round {c.plan!.round}.</p>
            </div>
          ))}
        </Panel>
      </Group>

      {/* ── Estimated ── */}
      {view.results.estimated.length > 0 && (
        <Group one basis="estimated" title="Estimated" line="Worked out from the welcome questions. Not results, and not in any figure above.">
          <Panel id="estimates" title="Estimates" right={<span data-estimate-count>{view.results.estimated.length}</span>}>
            <Capped id="estimates" limit={6} items={view.results.estimated} render={(e) => <ResultLine e={e} />} />
          </Panel>
        </Group>
      )}

      {/* ── Research ── */}
      <Group one basis="research" title="Research" line="Only what this person linked to their account themselves.">
        <Panel id="research" title="Research responses">
          {responses.length ? (
            <ul className="divide-y divide-line/60">{responses.map((r) => (
              <li key={r.id}><button onClick={() => navigate(`/hub/research/${r.study}/${r.id}`)} data-response={r.id} className="pressable flex w-full items-center justify-between gap-3 py-2.5 text-left text-[13px]"><span><span className="block">The Why Behind Movement</span><span className="block text-[11.5px] text-ink-3">{r.status === 'completed' ? 'Finished' : 'Started'} {day(r.submitted_at ?? r.started_at)}{research.sample ? ' · sample' : ''}</span></span><ChevronRight size={16} className="shrink-0 text-ink-3" /></button></li>
            ))}</ul>
          ) : <p className="text-[12.5px] text-ink-3" data-none="research">Research answers are anonymous. One is shown here only when the person asked to be invited and said that this account is theirs. {research.status === 'ok' ? 'This athlete has not.' : research.status === 'loading' || research.status === 'idle' ? 'Looking.' : 'Responses cannot be read right now.'}</p>}
        </Panel>
      </Group>

      {/* ── Insights and notes ── */}
      <section data-basis-group="notes" aria-label="Insights and notes">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-[16px] font-medium" data-group-title>Insights and notes</h2><span className="text-[12px] text-ink-3">What was noticed about this athlete. Each says how it is known.</span></div>
          <Button onClick={addNote} id="add-note"><Plus size={14} />Add a note about this athlete</Button>
        </div>
        <Panel id="notes">
          {notes.length ? (
            <ul className="divide-y divide-line/60">{notes.map((n) => {
              const d = n.data as InsightData
              return (
                <li key={n.id}><button onClick={() => navigate(`/hub/item/${n.id}`)} data-note={n.id} className="pressable flex w-full items-center justify-between gap-3 py-2.5 text-left text-[13px]">
                  <span className="min-w-0"><span className="block truncate">{n.title || 'Untitled note'}</span>{n.body && <span className="block truncate text-[11.5px] text-ink-3">{n.body}</span>}</span>
                  <span className="flex shrink-0 items-center gap-2">{d.source === 'ai' && <Pill tone="warn">AI-generated</Pill>}<BasisTag basis={d.basis ?? 'hypothesis'} /><ChevronRight size={16} className="text-ink-3" /></span>
                </button></li>
              )
            })}</ul>
          ) : <p className={cx('text-[12.5px] text-ink-3')} data-none="notes">Nothing noted yet. A note you add is kept as a hypothesis until you say otherwise.<How>Notes and insights are the hub’s own records. They are never shown to the athlete, never change their training or results, and anything an AI proposed is always marked as such.</How></p>}
        </Panel>
      </section>
    </Page>
  )
}
