/**
 * The intelligence section (the fifth brief §7, the sixth §4 and §7): what the data says to the questions the owner
 * asks, each answer with how it is known and what it rests on; the insights he has kept; and an AI as an assistant
 * that proposes and changes nothing.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, ChevronDown, Copy, Plus } from 'lucide-react'
import { cx } from '@/lib/format'
import { useHub } from '../data/hubStore'
import { useResearchData } from '../data/researchData'
import { useSnapshot } from '../data/useHubData'
import { buildBrief, parseAnswer, type AiDraft } from '../model/ai'
import { QUESTIONS, findings, type Finding, type Resp } from '../model/insights'
import { byPriority, isOpen, ofKind, statusOf, type InsightData } from '../model/items'
import { earliest } from '../model/metrics'
import { REF_WORD, refHref } from '../model/refs'
import { BASIS, type Basis, type Range, type Ref } from '../model/types'
import { BasisTag, Button, Empty, Note, Page, Panel, Pill, RangePick, TextArea, useFilters } from '../ui'

export function Refs({ refs }: { refs: Ref[] }) {
  if (!refs.length) return <p className="text-[12px] text-ink-3">No single source to open: it is a count of what is absent.</p>
  return (
    <div className="grid gap-1.5 sm:grid-cols-2" data-refs>
      {refs.map((r, i) => { const to = refHref(r); const inner = (<><span className="block font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">{REF_WORD[r.type]}</span><span className="block truncate text-[12.5px]">{r.label}</span>{r.value && <span className="block text-[11.5px] text-ink-3">{r.value}</span>}</>); return to ? <Link key={i} to={to} data-ref={r.type} className="block rounded-[8px] border border-line px-2.5 py-1.5 hover:border-line-strong">{inner}</Link> : <div key={i} data-ref={r.type} className="rounded-[8px] border border-line px-2.5 py-1.5">{inner}</div> })}
    </div>
  )
}

function FindingCard({ f, keptId, onKeep }: { f: Finding; keptId: string | undefined; onKeep: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div data-finding={f.key.split('@')[0]} data-finding-basis={f.basis} className="border-t border-line/60 py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[14px] leading-snug font-medium">{f.title}</div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{f.detail}</p>
        </div>
        <BasisTag basis={f.basis} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(!open)} aria-expanded={open} data-evidence className="pressable inline-flex items-center gap-1 text-[12px] text-ink-2 hover:text-ink">Evidence{f.refs.length ? ` (${f.refs.length})` : ''}<ChevronDown size={13} className={cx('transition-transform', open && 'rotate-180')} /></button>
        <span className="flex-1" />
        {keptId ? <Link to={`/hub/item/${keptId}`} data-kept className="inline-flex items-center gap-1 text-[12px] text-good"><Check size={13} />Kept as an insight</Link> : <Button id="keep" onClick={onKeep}><Plus size={14} />Keep as an insight</Button>}
      </div>
      {open && (
        <div className="rise mt-2.5 space-y-2.5" data-evidence-open>
          <p className="text-[12px] text-ink-3"><span className="text-ink-2">How it was worked out.</span> {f.how}</p>
          <Refs refs={f.refs} />
        </div>
      )}
    </div>
  )
}

export default function Insights() {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const items = useHub((s) => s.items)
  const research = useResearchData()
  useEffect(() => { if (research.status === 'idle') void research.load(snap.sample) }, [research, snap.sample])
  const first = useMemo(() => earliest(snap), [snap])
  const { preset, setPreset, range, label } = useFilters(snap.now, first)
  const responses = research.responses as unknown as Resp[]
  const found = useMemo(() => findings(snap, range, responses, items), [snap, range, responses, items])
  const insights = useMemo(() => ofKind(items, 'insight').sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || byPriority(a, b)), [items])
  const keptBy = useMemo(() => new Map(insights.flatMap((i) => { const k = (i.data as InsightData).key; return k ? [[k, i.id] as const] : [] })), [insights])

  const keep = (f: Finding) => {
    const id = useHub.getState().create('insight', { title: f.title, body: f.detail, data: { basis: f.basis, source: 'rule', key: f.key, how: f.how, refs: f.refs } satisfies InsightData }, `Kept from the hub’s findings for ${label}`)
    navigate(`/hub/item/${id}`)
  }
  const own = () => navigate(`/hub/item/${useHub.getState().create('insight', { title: '', data: { basis: 'hypothesis', source: 'own', refs: [] } satisfies InsightData }, 'Your own note')}`)

  return (
    <Page eyebrow="Understand" title="Insights" lead="What the data says to the questions you ask of it. Every answer says how it is known and opens the evidence it rests on. Keep one as an insight to turn it into a project, an experiment or a decision."
      actions={<><RangePick value={preset} onChange={setPreset} /><Button id="own-insight" onClick={own}><Plus size={15} />Your own insight</Button></>}>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5" data-legend aria-label="How something is known">
        {(Object.keys(BASIS) as Basis[]).map((b) => <span key={b} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-3"><BasisTag basis={b} />{BASIS[b].line}</span>)}
      </div>

      {QUESTIONS.map(([id, ask]) => {
        const list = found.filter((f) => f.question === id)
        return (
          <Panel key={id} id={`q-${id}`} title={ask} right={label}>
            {list.length === 0 ? <p className="text-[13px] text-ink-3">{id === 'next' ? 'Nothing follows from the findings above for this period.' : 'There is no data to answer this for the period chosen.'}</p> : list.map((f) => <FindingCard key={f.key} f={f} keptId={keptBy.get(f.key)} onKeep={() => keep(f)} />)}
          </Panel>
        )
      })}

      <Panel id="kept" title="Insights you have kept" right={`${insights.filter(isOpen).length} open`}>
        {insights.length === 0 ? <Empty title="None yet">Keep a finding above, take something up from the research, or write your own.</Empty> : insights.map((i) => { const d = i.data as InsightData; return (
          <Link key={i.id} to={`/hub/item/${i.id}`} data-insight={i.id} className="flex items-center gap-3 border-t border-line/60 py-2.5 first:border-t-0">
            <span className="min-w-0 flex-1"><span className={cx('block truncate text-[13.5px]', !isOpen(i) && 'text-ink-3')}>{i.title || 'Untitled insight'}</span><span className="block text-[11.5px] text-ink-3">{(d.refs ?? []).length} {(d.refs ?? []).length === 1 ? 'source' : 'sources'}{d.source === 'ai' ? ' · proposed by an AI' : d.source === 'own' ? ' · your own note' : ''}</span></span>
            <BasisTag basis={d.basis ?? 'hypothesis'} />
            <Pill tone={isOpen(i) ? 'plain' : 'quiet'}>{statusOf(i).label}</Pill>
          </Link>
        ) })}
      </Panel>

      <Assistant found={found} responses={responses} label={label} range={range} written={research.status === 'ok'} />
    </Page>
  )
}

/** AI as an assistant: a brief out, hypotheses back in. Two steps the owner takes; the AI touches nothing. */
function Assistant({ found, responses, label, range, written }: { found: Finding[]; responses: Resp[]; label: string; range: Range; written: boolean }) {
  const snap = useSnapshot()
  const navigate = useNavigate()
  const [withWords, setWithWords] = useState(false)
  const [copied, setCopied] = useState(false)
  const [answer, setAnswer] = useState('')
  const [read, setRead] = useState<{ drafts: AiDraft[]; refused: { title: string; why: string }[]; error: string | null } | null>(null)
  const brief = useMemo(() => buildBrief(snap, range, responses, found, { written: withWords && written }), [snap, range, responses, found, withWords, written])

  const copy = async () => { try { await navigator.clipboard.writeText(brief.text); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* The text is also in the box below. */ } }
  const add = () => {
    if (!read) return
    const hub = useHub.getState()
    const ids = read.drafts.map((d) => hub.create('insight', { title: d.title, body: d.body + (d.task ? `\n\nSuggested next step: ${d.task}` : ''), data: { basis: 'hypothesis', source: 'ai', how: `Proposed by an AI from the hub’s brief for ${label}. Not checked: it is a possible explanation, and the sources below are what it named.`, refs: d.refs } satisfies InsightData }, 'Proposed by an AI, from a brief of the hub'))
    setAnswer(''); setRead(null)
    if (ids.length === 1) navigate(`/hub/item/${ids[0]}`)
  }

  return (
    <Panel id="assistant" title="AI as an assistant" how="The app cannot ask an AI by itself: that needs a server that keeps a key, and there is none yet. So it is two steps you take. The AI sees only the text you copy, and what it proposes waits for you as a hypothesis.">
      <p className="text-[13px] leading-relaxed text-ink-2">An AI can read the figures and the research and propose explanations. It changes nothing: not the app, not an athlete’s record, not the scoring, not a course. What it proposes is kept as a <b className="font-medium text-ink">hypothesis</b>, marked as an AI’s, with the sources it named.</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div data-ai-step="1">
          <div className="text-[13.5px] font-medium">1. Copy the brief and give it to an AI</div>
          <p className="mt-1 text-[12px] text-ink-3">It holds the measurements with how they are calculated, the findings, and the research in counts. No name, no email, no account. Athletes appear as counts only.</p>
          <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-[12.5px] text-ink-2">
            <input type="checkbox" data-ai-written checked={withWords} onChange={(e) => setWithWords(e.target.checked)} disabled={!written} className="mt-[3px] h-4 w-4 shrink-0" />
            <span>Include what participants wrote, without names. <span className="text-ink-3">You then send their words to the AI service you paste this into. That is your decision to make.</span></span>
          </label>
          <div className="mt-2.5 flex items-center gap-3"><Button kind="primary" id="copy-brief" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy the brief'}</Button><span className="text-[11.5px] text-ink-3" data-brief-size>{Math.round(brief.text.length / 100) / 10}k characters · {Object.keys(brief.sources).length} sources</span></div>
        </div>
        <div data-ai-step="2">
          <div className="text-[13.5px] font-medium">2. Paste what it answered</div>
          <p className="mt-1 text-[12px] text-ink-3">Only ideas that name sources from the brief are kept. The rest is refused, and you are told which.</p>
          <div className="mt-2.5"><TextArea id="ai-answer" rows={4} value={answer} onChange={(v) => { setAnswer(v); setRead(null) }} placeholder='{"hypotheses":[…]}' /></div>
          <div className="mt-2"><Button id="read-answer" disabled={!answer.trim()} onClick={() => setRead(parseAnswer(answer, brief.sources))}>Read it</Button></div>
        </div>
      </div>
      {read && (
        <div className="mt-4 space-y-2.5" data-ai-read>
          {read.error && <Note tone="warn">{read.error}</Note>}
          {read.drafts.map((d, i) => <div key={i} data-ai-draft className="rounded-[10px] border border-line p-3"><div className="flex items-start justify-between gap-3"><span className="text-[13.5px] font-medium">{d.title}</span><BasisTag basis="hypothesis" /></div><p className="mt-1 text-[12.5px] whitespace-pre-line text-ink-2">{d.body}</p><p className="mt-1.5 text-[11.5px] text-ink-3">Rests on: {d.refs.map((r) => r.label).join(' · ')}</p></div>)}
          {read.refused.map((r, i) => <div key={i} data-ai-refused className="rounded-[10px] border border-warn/40 p-3 text-[12.5px]"><span className="font-medium">Refused: {r.title}</span><span className="block text-ink-3">{r.why}</span></div>)}
          {read.drafts.length > 0 && <Button kind="primary" id="add-drafts" onClick={add}>Keep {read.drafts.length === 1 ? 'it' : `these ${read.drafts.length}`} as {read.drafts.length === 1 ? 'a hypothesis' : 'hypotheses'}</Button>}
        </div>
      )}
    </Panel>
  )
}
