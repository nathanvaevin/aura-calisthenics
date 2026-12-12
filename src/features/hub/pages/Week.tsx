/**
 * The weekly management overview (the sixth brief, §6): one week in the eight questions the owner asks of it. Short
 * on purpose: each part is a few lines and leads to where the detail is.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react'
import { useHub } from '../data/hubStore'
import { useResearchData } from '../data/researchData'
import { useSnapshot } from '../data/useHubData'
import { KINDS, statusOf, type WeekData } from '../model/items'
import type { Resp } from '../model/insights'
import { addDays, rangeLabel, weekStart } from '../model/time'
import { show } from '../model/types'
import { weekText, weekView } from '../model/week'
import { BasisTag, Button, Delta, Empty, How, Note, Page, Panel, Pill, TextArea } from '../ui'

function Own({ value, onSave, placeholder, id }: { value: string; onSave: (v: string) => void; placeholder: string; id: string }) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return <TextArea id={id} rows={3} value={v} onChange={setV} onBlur={() => v !== value && onSave(v)} placeholder={placeholder} />
}

export default function Week() {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const items = useHub((s) => s.items), events = useHub((s) => s.events)
  const research = useResearchData()
  useEffect(() => { if (research.status === 'idle') void research.load(snap.sample) }, [research, snap.sample])
  const [day, setDay] = useState(() => weekStart(new Date()))
  const [copied, setCopied] = useState(false)
  const v = useMemo(() => weekView(snap, day, { items, events }, research.responses as unknown as Resp[]), [snap, day, items, events, research.responses])
  const label = rangeLabel(v.range)
  const thisWeek = weekStart(snap.now).getTime() === day.getTime()
  const review = (v.review?.data ?? {}) as WeekData

  /** The owner's words for the week: the review is made the first time something is written. */
  const write = (key: 'learned' | 'focus') => (text: string) => {
    const hub = useHub.getState()
    if (v.review) hub.setData(v.review.id, { [key]: text })
    else hub.create('week', { title: `Week of ${label}`, data: { week: v.key, [key]: text } }, 'Weekly review written')
  }
  const copy = async () => { try { await navigator.clipboard.writeText(weekText(v, label, show)); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* Copying is a convenience. */ } }

  return (
    <Page eyebrow="See" title={thisWeek ? 'This week' : `Week of ${label}`} lead={`${label}.${v.running ? ' The week is still running: its numbers are not final, and the comparison is with the whole week before.' : ' Compared with the week before.'}`}
      actions={<>
        <Button id="prev-week" onClick={() => setDay(addDays(day, -7))}><ChevronLeft size={15} />Week before</Button>
        <Button id="next-week" disabled={thisWeek} onClick={() => setDay(addDays(day, 7))}>Week after<ChevronRight size={15} /></Button>
        <Button id="copy-week" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy as text'}</Button>
      </>}>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
        <Panel id="happened" title="What happened this week?">
          <div className="space-y-2" data-week-numbers>
            {v.numbers.map((m) => (
              <div key={m.def.id} data-week-number={m.def.id} className="flex items-baseline justify-between gap-3 text-[13.5px]">
                <span className="flex min-w-0 items-center gap-1 text-ink-2">{m.def.name}<How>{m.def.how}</How></span>
                <span className="flex shrink-0 items-baseline gap-2"><Delta diff={m.diff} unit={m.def.unit} upGood={m.def.upGood} vs="the week before" /><b className="font-medium" style={{ fontVariantNumeric: 'tabular-nums' }}>{show(m.now.value, m.def.unit)}</b></span>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 border-t border-line/60 pt-2 text-[13.5px]" data-week-research>
              <Link to="/hub/research/why-1" className="text-ink-2 hover:text-ink">Research: started · finished</Link>
              <b className="font-medium">{research.status === 'ok' ? `${v.research.started} · ${v.research.finished}` : '–'}</b>
            </div>
          </div>
        </Panel>

        <Panel id="active" title="How active are the athletes?" how="Activity is what was recorded in the app. It is not a measure of motivation.">
          {(() => { const a = v.numbers.find((m) => m.def.id === 'active')!, s = v.numbers.find((m) => m.def.id === 'sessions')!, p = v.numbers.find((m) => m.def.id === 'perWeek')!; return (
            <p className="text-[14px] leading-relaxed" data-week-active>
              {a.now.value ? <><b className="font-medium">{a.now.value} of {a.now.of}</b> athletes finished at least one session, <b className="font-medium">{s.now.value}</b> sessions in all{p.now.value !== null ? <>, {show(p.now.value, 'perWeek')} each on average</> : null}.</> : <>Nobody has finished a session in the app this week{v.running ? ' yet' : ''}.</>}
              {a.was.value !== null && <span className="text-ink-2"> The week before: {a.was.value} athletes, {s.was.value} sessions.</span>}
            </p>
          ) })()}
          <div className="mt-3"><Link to="/hub/athletes" className="text-[12.5px] text-ink-2 underline underline-offset-2 hover:text-ink">Open the athletes</Link></div>
        </Panel>

        <Panel id="improved" title="What has improved?" how="Measurements that moved in the good direction against the week before. It says that they moved, not why.">
          {v.improved.length === 0 ? <p className="text-[13px] text-ink-3">{v.running ? 'Nothing is above the week before yet. The week is still running.' : 'No measurement is above the week before.'}</p> : (
            <ul className="space-y-1.5">{v.improved.map((m) => <li key={m.def.id} className="flex items-baseline justify-between gap-3 text-[13.5px]"><span>{m.def.name}</span><span className="text-ink-2">{show(m.was.value, m.def.unit)} → <b className="font-medium text-ink">{show(m.now.value, m.def.unit)}</b></span></li>)}</ul>
          )}
        </Panel>

        <Panel id="attention" title="What problems need attention?">
          {v.attention.length === 0 ? <p className="text-[13px] text-ink-3">Nothing the hub can see. That is not proof that nothing is wrong: it sees only what is recorded.</p> : (
            <ul className="space-y-2.5" data-week-attention>{v.attention.map((a) => (
              <li key={a.id} data-attention={a.id}>
                {a.to ? <Link to={a.to} className="text-[13.5px] font-medium underline-offset-2 hover:underline">{a.text}</Link> : <span className="text-[13.5px] font-medium">{a.text}</span>}
                {a.detail && <span className="block text-[12px] text-ink-3">{a.detail}</span>}
              </li>
            ))}</ul>
          )}
        </Panel>

        <Panel id="learned" title="What did we learn?">
          {v.learned.length > 0 && <ul className="mb-3 space-y-1.5">{v.learned.map((l) => <li key={l.item.id} className="flex items-start gap-2 text-[13px]"><Link to={`/hub/item/${l.item.id}`} className="min-w-0 flex-1 hover:underline">{l.text}</Link>{l.item.kind === 'insight' && <BasisTag basis={((l.item.data as { basis?: 'hypothesis' }).basis) ?? 'hypothesis'} />}</li>)}</ul>}
          <Own id="week-learned" value={review.learned ?? ''} onSave={write('learned')} placeholder="In your own words: what this week taught you. Kept with the week." />
        </Panel>

        <Panel id="projects" title="Which projects are progressing?">
          {v.progress.length === 0 && v.quiet.length === 0 ? <Empty title="No projects yet" action={<Button id="to-projects" onClick={() => navigate('/hub/projects')}>Open projects</Button>}>A project follows a change from idea to result.</Empty> : (
            <div className="space-y-3">
              {v.progress.map((p) => (
                <Link key={p.item.id} to={`/hub/item/${p.item.id}`} data-week-project={p.item.id} className="block rounded-[10px] border border-line px-3 py-2.5 hover:border-line-strong">
                  <span className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-[13.5px] font-medium">{p.item.title}</span><Pill>{statusOf(p.item).label}</Pill></span>
                  <span className="mt-0.5 block text-[12px] text-ink-3">{p.events.length} {p.events.length === 1 ? 'change' : 'changes'} this week{p.tasksDone ? ` · ${p.tasksDone} ${p.tasksDone === 1 ? 'task' : 'tasks'} done` : ''} · last: {p.events[p.events.length - 1].text}</span>
                </Link>
              ))}
              {v.quiet.length > 0 && <p className="text-[12.5px] text-ink-3">Nothing happened this week in: {v.quiet.map((q, i) => <span key={q.id}>{i > 0 && ', '}<Link to={`/hub/item/${q.id}`} className="underline underline-offset-2 hover:text-ink">{q.title}</Link></span>)}.</p>}
            </div>
          )}
        </Panel>

        <Panel id="decisions" title="Which decisions are waiting for me?">
          {v.decisions.length === 0 ? <p className="text-[13px] text-ink-3">None. A decision is added on a project or a campaign, or made from an insight.</p> : (
            <ul className="space-y-1.5" data-week-decisions>{v.decisions.map((d) => <li key={d.id}><Link to={`/hub/item/${d.id}`} className="flex items-center justify-between gap-2 text-[13.5px] hover:underline"><span className="min-w-0 truncate">{d.title}</span>{d.due && <span className="shrink-0 text-[12px] text-ink-3">by {d.due}</span>}</Link></li>)}</ul>
          )}
        </Panel>

        <Panel id="focus" title="What should we focus on next week?">
          <Own id="week-focus" value={review.focus ?? ''} onSave={write('focus')} placeholder="One or two things. Kept with the week, and shown here next week." />
          {v.next.length > 0 && (
            <div className="mt-3">
              <div className="mb-1.5 font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">Open tasks, most urgent first</div>
              <ul className="space-y-1">{v.next.map((t) => <li key={t.id}><Link to={`/hub/item/${t.parentId ?? t.id}`} className="flex items-center justify-between gap-2 text-[13px] text-ink-2 hover:text-ink"><span className="min-w-0 truncate">{t.title}</span><span className="shrink-0 text-[11.5px] text-ink-3">{t.due ? `due ${t.due}` : KINDS.task.statuses.find((s) => s.id === t.status)?.label}</span></Link></li>)}</ul>
            </div>
          )}
        </Panel>
      </div>

      {research.status !== 'ok' && research.status !== 'idle' && research.status !== 'loading' && <Note>Research numbers are not shown: responses cannot be read right now. Open Research to see why.</Note>}
    </Page>
  )
}
