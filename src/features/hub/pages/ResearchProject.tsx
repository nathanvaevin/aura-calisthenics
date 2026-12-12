/**
 * One research project in the hub (the owner's fifth brief, §5): who took part, whether they finished, every
 * question, every world, groups beside each other, everything written, each response, and the link to send.
 * What a participant wrote is shown as they wrote it; a count of words is called a count of words; small numbers
 * are said to be small. Anything here that could become work can be taken up as an insight, with what it rests on.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Check, Copy, Download, ExternalLink, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { QrCode } from '@/ui/QrCode'
import { cx } from '@/lib/format'
import { MINUTES, STEPS, STUDY, WORLDS, stepById, worldById, type Step } from '@/features/research/study'
import type { StoredResponse } from '@/features/research/stored'
import { PROBLEMS, counted, removeTests, useResearch } from '../data/researchData'
import { useHub } from '../data/hubStore'
import { live } from '../model/items'
import type { Measure, MetricDef, Ref } from '../model/types'
import { COMPARE, FEW, SPLIT_BY, crossTab, fewNote, ideasOf, minutes, positionCheck, questionStats, summary, terms, toCsv, worldStats, type OpenAnswer, type WorldStats } from '../model/research'
import { Bars, BasisTag, Button, Columns, DataTable, Empty, Note, Page, Panel, Pill, Select, Split, Tile, type Column } from '../ui'

export const STUDIES: Record<string, { name: string; line: string }> = {
  [STUDY]: { name: 'The Why Behind Movement', line: `Why people train, and which worlds pull them in. Opened by a link, ${MINUTES}, with or without an account.` },
}

export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const responsePath = (id: string, study = STUDY) => `/hub/research/${study}/${id}`
const studyRef = (): Ref => ({ type: 'study', id: STUDY, label: STUDIES[STUDY].name })
export const responseRef = (r: Pick<StoredResponse, 'id' | 'started_at'>, value?: string): Ref => ({ type: 'response', id: r.id, label: `Response of ${when(r.started_at)}`, ...(value ? { value } : {}), at: r.started_at })

/** Something seen in the research becomes an insight of the hub, with what it rests on. Taken once: again opens the same one. */
export function useTakeUp() {
  const navigate = useNavigate()
  return (title: string, body: string, key: string, how: string, refs: Ref[]) => {
    const hub = useHub.getState()
    const id = live(hub.items).find((i) => i.kind === 'insight' && i.data.key === key)?.id ?? hub.create('insight', { title, body, data: { basis: 'research', source: 'own', key, how, refs } }, 'Taken up from the research')
    navigate(`/hub/item/${id}`)
  }
}

export function TakeUp({ onClick, id }: { onClick: () => void; id: string }) {
  return <button type="button" onClick={onClick} data-take-up={id} title="Keep this as an insight, with what it rests on" className="pressable inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2 hover:text-ink"><Plus size={12} />Take up</button>
}

/** What someone wrote, as they wrote it, with the way to their whole response. */
export function Quote({ text, responseId, label, right }: { text: string; responseId: string; label?: string; right?: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-line bg-surface-2 px-3.5 py-2.5" data-quote={responseId}>
      {label && <div className="mb-1 font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">{label}</div>}
      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink">“{text}”</p>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <Link to={responsePath(responseId)} className="text-[11.5px] text-ink-3 underline underline-offset-2 hover:text-ink">Open the response</Link>
        {right}
      </div>
    </div>
  )
}

/** A long list, a few at first. */
function Some<T>({ items, first = 6, render, noun }: { items: T[]; first?: number; render: (item: T, i: number) => ReactNode; noun: string }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, first)
  return (
    <div className="space-y-2">
      {shown.map(render)}
      {items.length > first && <button type="button" onClick={() => setAll(!all)} data-show-all className="text-[12px] text-ink-2 underline underline-offset-2">{all ? 'Show fewer' : `Show all ${items.length} ${noun}`}</button>}
    </div>
  )
}

const TABS = [['overview', 'Overview'], ['questions', 'Questions'], ['worlds', 'Worlds'], ['compare', 'Compare'], ['ideas', 'Ideas'], ['responses', 'Responses'], ['share', 'Share']] as const
type TabId = (typeof TABS)[number][0]

const def = (id: string, name: string, how: string, unit: MetricDef['unit'] = 'count'): Pick<MetricDef, 'id' | 'name' | 'unit' | 'basis' | 'how' | 'upGood'> => ({ id, name, unit, basis: 'research', how, upGood: true })
const asked = (s: Step) => s.kind === 'text' || s.kind === 'one' || s.kind === 'many' || s.kind === 'guide'
const short = (s: string, n = 44) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export default function ResearchProject() {
  const { study } = useParams()
  const [params, setParams] = useSearchParams()
  const data = useResearch()
  const tab: TabId = TABS.find(([id]) => id === params.get('tab'))?.[0] ?? 'overview'
  const rows = useMemo(() => counted(data.responses), [data.responses])
  const tests = useMemo(() => data.responses.filter((r) => r.source === 'test'), [data.responses])
  const sum = useMemo(() => summary(rows, data.contacts), [rows, data.contacts])

  if (study !== STUDY) return <Page title="Research" eyebrow="Research project"><Empty title="There is no research project at this address" action={<Link to="/hub/research" className="text-[13px] underline">All research projects</Link>} /></Page>

  const problem = data.status === 'off' || data.status === 'missing' || data.status === 'denied' || data.status === 'offline' ? data.status : null
  const m = (value: number | null, n: number, note?: string): Measure => ({ value, n, note })
  const none = 'Nobody has started yet.'

  return (
    <Page
      eyebrow={<span className="inline-flex flex-wrap items-center gap-2">Research project <BasisTag basis="research" />{data.sample && <span data-sample-responses className="tracking-normal normal-case"><Pill tone="warn">Made-up responses</Pill></span>}</span>}
      title={STUDIES[STUDY].name}
      lead={STUDIES[STUDY].line}
      actions={<Button id="refresh" kind="quiet" onClick={() => void data.reload()}><RefreshCw size={14} />Refresh</Button>}
    >
      {problem && (
        <div data-problem={problem} role="status"><Note tone="warn"><span className="flex flex-wrap items-center justify-between gap-3"><span>{PROBLEMS[problem]} The link below still works: answers that cannot be stored wait on each person’s device.</span><Button id="retry" onClick={() => void data.reload()}>Try again</Button></span></Note></div>
      )}
      {data.status === 'loading' && !data.responses.length && <p className="text-[13px] text-ink-3" data-loading>Reading the responses…</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-research-tiles>
        <Tile def={def('participants', 'Participants', 'Responses that were started, each by someone who agreed to take part. Your own test runs are not counted. One person can answer more than once, from another device.')} measure={m(problem ? null : sum.started, sum.started, problem ? 'Not read.' : undefined)} />
        <Tile def={def('completion', 'Completion rate', 'Responses handed in at the end, divided by responses started.', 'percent')} measure={m(sum.rate, sum.completed, problem ? 'Not read.' : none)} label={`Completion rate${sum.started ? ` · ${sum.completed} of ${sum.started}` : ''}`} />
        <Tile def={def('time', 'Median time, in minutes', 'Of the responses handed in: the time in the middle, half took less and half took more. Time away from the screen is counted too.')} measure={m(sum.medianSeconds === null ? null : sum.medianSeconds / 60, sum.completed, problem ? 'Not read.' : 'Nobody has finished yet.')} />
        <Tile def={def('invited', 'Asked to be invited', 'People who left a name and an address at the end, to try new things first. Only they are known by name.')} measure={m(problem ? null : sum.invited, sum.invited, problem ? 'Not read.' : undefined)} />
      </div>

      <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0" aria-label="Parts of this research project" data-tabs>
        {TABS.map(([id, label]) => (
          <button key={id} type="button" data-tab={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setParams(id === 'overview' ? {} : { tab: id }, { replace: true })} className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-[13px]', tab === id ? 'border-line-strong bg-surface-2 text-ink' : 'border-transparent text-ink-2 hover:text-ink')}>
            {label}{id === 'responses' && rows.length ? ` · ${rows.length}` : ''}
          </button>
        ))}
      </nav>

      <div data-tab-body={tab} className="space-y-5">
        {tab === 'share' ? <Share tests={tests.length} /> : !rows.length && !tests.length ? (
          !problem && data.status === 'ok' ? <Empty title="No responses yet" action={<Button onClick={() => setParams({ tab: 'share' }, { replace: true })}>Get the link to send</Button>}>Send the link. Each response appears here as soon as someone starts.</Empty> : null
        ) : tab === 'overview' ? <Overview rows={rows} /> : tab === 'questions' ? <Questions rows={rows} /> : tab === 'worlds' ? <Worlds rows={rows} /> : tab === 'compare' ? <Compare rows={rows} /> : tab === 'ideas' ? <Ideas rows={rows} /> : <Responses rows={rows} tests={tests} />}
      </div>
    </Page>
  )
}

// ── Overview ─────────────────────────────────────────────────────────────

function Overview({ rows }: { rows: StoredResponse[] }) {
  const sum = useMemo(() => summary(rows), [rows])
  const takeUp = useTakeUp()
  const worst = sum.dropOff.reduce((a, d) => (d.stopped > a.stopped ? d : a), sum.dropOff[0])
  const unfinished = sum.started - sum.completed
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="by-day" title="Responses started, by day" how="Each column is the responses started on that day. Hover or touch a column for how many of them were finished.">
          <Columns name="Responses started by day" points={sum.byDay.map((d) => ({ label: new Date(`${d.day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: d.started, tip: `${d.completed} finished` }))} />
        </Panel>
        <Panel id="sources" title="Where answers came from" how="A link can carry a word (…/why?g=alumni). Responses are counted by that word. The plain link carries none.">
          <Split name="Responses by source" parts={sum.bySource} />
        </Panel>
      </div>
      <Panel
        id="drop-off" title="How far people came"
        how="For each step: how many responses got that far. A step inside a world only comes up for someone who chose a world, and an order only with two or more, so those rest on fewer people (n)."
        right={unfinished > 0 && worst.stopped > 0 ? <TakeUp id="drop-off" onClick={() => takeUp(`Most people who stop, stop at “${short(worst.ask, 60)}”`, `${worst.stopped} of the ${unfinished} unfinished responses stopped on this step. It says where they stopped, not why.`, `research:${STUDY}:drop:${worst.stepId}`, 'Unfinished responses, counted by the step they were on when they stopped.', [studyRef(), { type: 'question', id: worst.stepId, label: worst.ask, value: `${worst.stopped} stopped here` }])} /> : undefined}
      >
        {unfinished > 0 && <p className="mb-3 text-[12.5px] text-ink-2" data-stops>{unfinished} of {sum.started} did not finish. {worst.stopped > 0 && <>Most of them ({worst.stopped}) stopped at “{worst.ask}”.</>}</p>}
        <Bars name="Responses that reached each step" max={Math.max(sum.started, 1)} rows={sum.dropOff.map((d, i) => ({ id: d.stepId, label: `${i + 1}. ${d.ask}`, value: d.reached, n: d.n < sum.started ? d.n : undefined, note: d.stopped ? `${d.stopped} stopped here` : undefined }))} />
        {fewNote(sum.started) && <p className="mt-3 text-[12px] text-ink-3">{fewNote(sum.started)}</p>}
      </Panel>
    </>
  )
}

// ── Questions ────────────────────────────────────────────────────────────

function Questions({ rows }: { rows: StoredResponse[] }) {
  const [only, setOnly] = useState('all')
  const takeUp = useTakeUp()
  const steps = STEPS.filter(asked)
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Select id="question" label="Question" className="w-full sm:w-[420px]" value={only} onChange={setOnly} options={[{ value: 'all', label: 'Every question, in order' }, ...steps.map((s, i) => ({ value: s.id, label: `${i + 1}. ${s.ask}` }))]} />
        <span className="text-[12px] text-ink-3">Answers are shown as they were given. Nothing is summarised.</span>
      </div>
      {steps.filter((s) => only === 'all' || s.id === only).map((s) => {
        const q = questionStats(s, rows)
        const top = q.options.reduce<typeof q.options[number] | null>((a, o) => (o.count > (a?.count ?? 0) ? o : a), null)
        return (
          <Panel
            key={s.id} id={`q-${s.id}`} title={s.ask}
            how={s.kind === 'text' ? 'An open question: every answer is listed, newest first. Someone who wrote nothing skipped it.' : s.kind === 'many' ? 'Several answers could be tapped. Each bar is the number of people who tapped that answer, of those who answered.' : 'One answer could be tapped. Each bar is the number of people who gave it.'}
            right={<><span data-answered>{q.answered} of {q.reached} answered</span>{q.answered > 0 && <TakeUp id={`q-${s.id}`} onClick={() => takeUp(
              s.kind === 'text' ? `Answers to “${short(s.ask, 70)}”` : `“${short(s.ask, 60)}”: ${top?.label ?? 'no answer'} most often`,
              s.kind === 'text' ? `${q.answered} people wrote an answer. Read them in the research project.` : `${q.options.filter((o) => o.count).map((o) => `${o.label}: ${o.count}`).join(' · ')}. ${q.answered} of ${q.reached} answered.`,
              `research:${STUDY}:q:${s.id}`, s.kind === 'text' ? 'Written answers, as given.' : 'Answers counted, of those who answered the question.',
              [studyRef(), { type: 'question', id: s.id, label: s.ask, value: `${q.answered} answered` }, ...q.answers.slice(0, 20).map((a) => ({ type: 'response' as const, id: a.responseId, label: `Response of ${when(a.at)}`, value: a.text }))],
            )} />}</>}
          >
            {q.options.length > 0 && <Bars name={s.ask} max={Math.max(q.answered, 1)} rows={q.options.map((o) => ({ id: o.id, label: o.label, value: o.count, note: o.share === null ? undefined : `${Math.round(o.share)}% of those who answered` }))} />}
            {q.options.length > 0 && fewNote(q.answered) && <p className="mt-3 text-[12px] text-ink-3" data-few>{fewNote(q.answered)}</p>}
            {q.other.length > 0 && <div className="mt-4"><div className="mb-2 text-[12px] text-ink-2">Written under “something else”</div><Some items={q.other} noun="answers" render={(a) => <Quote key={a.responseId} text={a.text} responseId={a.responseId} />} /></div>}
            {s.kind === 'text' && (q.answers.length ? <Some items={q.answers} noun="answers" render={(a) => <Quote key={a.responseId} text={a.text} responseId={a.responseId} />} /> : <p className="text-[12.5px] text-ink-3">Nobody has written an answer yet.</p>)}
          </Panel>
        )
      })}
    </>
  )
}

// ── Worlds ───────────────────────────────────────────────────────────────

function Worlds({ rows }: { rows: StoredResponse[] }) {
  const stats = useMemo(() => worldStats(rows), [rows])
  const pos = useMemo(() => positionCheck(rows), [rows])
  const [open, setOpen] = useState<string | null>(null)
  const takeUp = useTakeUp()
  const shown = stats[0]?.shown ?? 0
  const sel = stats.find((w) => w.id === open) ?? null
  // What opens does so below the table: bring it into sight.
  const opened = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) opened.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [open])
  const num = (v: number | null, d = 0) => (v === null ? '–' : v.toFixed(d))
  const columns: Column<WorldStats>[] = [
    { id: 'name', head: 'World', cell: (w) => <span className="font-medium">{w.name}</span>, sort: (w) => w.name },
    { id: 'picked', head: 'Picked', align: 'right', cell: (w) => w.picked, sort: (w) => w.picked },
    { id: 'rate', head: 'Of those shown', align: 'right', hideOnPhone: true, cell: (w) => (w.pickRate === null ? '–' : `${Math.round(w.pickRate)}%`), sort: (w) => w.pickRate },
    { id: 'first', head: 'Put first', align: 'right', cell: (w) => w.first, sort: (w) => w.first },
    { id: 'rank', head: 'Average place', align: 'right', hideOnPhone: true, cell: (w) => (w.meanRank === null ? '–' : `${num(w.meanRank, 1)} · n ${w.ranked}`), sort: (w) => w.meanRank },
    { id: 'love', head: 'Love it', align: 'right', cell: (w) => w.love, sort: (w) => w.love },
    { id: 'like', head: 'Like it', align: 'right', hideOnPhone: true, cell: (w) => w.like, sort: (w) => w.like },
    { id: 'no', head: 'Not for me', align: 'right', hideOnPhone: true, cell: (w) => w.no, sort: (w) => w.no },
    { id: 'rejected', head: 'Not wanted', align: 'right', cell: (w) => w.rejected, sort: (w) => w.rejected },
  ]
  const blend = (key: 'blendPlace' | 'blendAura') => stats.filter((w) => w[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, 6).map((w) => ({ id: w.id, label: w.name, value: w[key] }))
  return (
    <>
      <Panel
        id="worlds" title="The worlds, by what people did with them"
        how="Picked: chosen in the gallery (up to five). Of those shown: picked, divided by the responses that got as far as the gallery. Put first: first in the person’s own order. Average place: among people who put it in an order with another world, 1 is best. Love it, Like it, Not for me: the reaction once inside. Not wanted: named at the end as one they would not want."
        right={<span data-shown>{shown} saw the gallery</span>}
      >
        {fewNote(shown) && <p className="mb-3 text-[12.5px] text-ink-2" data-few>{fewNote(shown)}</p>}
        <DataTable rows={stats} columns={columns} rowKey={(w) => w.id} initial={{ id: 'picked', dir: -1 }} onRow={(w) => setOpen(open === w.id ? null : w.id)} />
        <p className="mt-3 text-[12px] text-ink-3">Touch a world to read what was written inside it. A world is listed by its name only: participants never saw the reason it was made around.</p>
      </Panel>

      {sel && (
        <div ref={opened} className="scroll-mt-28"><Panel
          id={`world-${sel.id}`} title={sel.name}
          right={<TakeUp id={`world-${sel.id}`} onClick={() => takeUp(`${sel.name}: picked by ${sel.picked} of ${sel.shown}`, `Put first ${sel.first} times. Love it ${sel.love}, like it ${sel.like}, not for me ${sel.no}. Named as not wanted ${sel.rejected} times.${fewNote(sel.shown) ? ` ${fewNote(sel.shown)}` : ''}`, `research:${STUDY}:world:${sel.id}`, 'Counted from what participants chose, ranked and said once inside the world.', [studyRef(), { type: 'world', id: sel.id, label: sel.name, value: `picked ${sel.picked} of ${sel.shown}` }, ...sel.notes.map((n) => ({ type: 'response' as const, id: n.responseId, label: 'A note written inside it', value: n.text }))])} />}
        >
          <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink-2">
            <span>Place taken for a world of one’s own: <b className="font-medium text-ink">{sel.blendPlace}</b></span>
            <span>Light taken: <b className="font-medium text-ink">{sel.blendAura}</b></span>
            <span>Stood first in the gallery: <b className="font-medium text-ink">{sel.shownFirst}</b>, then picked <b className="font-medium text-ink">{sel.pickedWhenFirst}</b></span>
          </div>
          {sel.notes.length ? <Some items={sel.notes} noun="notes" render={(n) => <Quote key={n.responseId} text={n.text} responseId={n.responseId} label={n.feeling === 'love' ? 'Love it' : n.feeling === 'like' ? 'Like it' : n.feeling === 'no' ? 'Not for me' : undefined} />} /> : <p className="text-[12.5px] text-ink-3">Nobody wrote a note inside this world.</p>}
        </Panel></div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel id="blend-place" title="A world of one’s own: whose place" how="At the end each person made one world from two: the place of one and the light of another. This counts whose place was taken.">
          {blend('blendPlace').length ? <Bars name="Place taken for a world of one’s own" rows={blend('blendPlace')} /> : <p className="text-[12.5px] text-ink-3">Nobody has made one yet.</p>}
        </Panel>
        <Panel id="blend-aura" title="A world of one’s own: whose light" how="The same, for the light round the character.">
          {blend('blendAura').length ? <Bars name="Light taken for a world of one’s own" rows={blend('blendAura')} /> : <p className="text-[12.5px] text-ink-3">Nobody has made one yet.</p>}
        </Panel>
      </div>

      <Panel id="position" title="Does standing first matter?" how="Each person is shown the worlds in an order of their own. This compares how often the world that stood first was picked with how often any world was picked. Two numbers to look at, not a proof.">
        {pos.first ? (
          <p className="text-[13.5px] leading-relaxed text-ink-2" data-position>
            The world that stood first was picked <b className="font-medium text-ink">{pos.pickedWhenFirst} of {pos.first}</b> times ({Math.round(pos.rateWhenFirst ?? 0)}%). Any world, wherever it stood, was picked <b className="font-medium text-ink">{Math.round(pos.rateOverall ?? 0)}%</b> of the times it was shown.
            {pos.first < FEW ? ' Too few to compare yet.' : (pos.rateWhenFirst ?? 0) > (pos.rateOverall ?? 0) + 10 ? ' Standing first went with being picked more often: read the table with that in mind.' : ' Standing first made little difference here.'}
          </p>
        ) : <p className="text-[12.5px] text-ink-3">No response has kept the order it was shown yet.</p>}
      </Panel>
    </>
  )
}

// ── Compare ──────────────────────────────────────────────────────────────

function Compare({ rows }: { rows: StoredResponse[] }) {
  const [by, setBy] = useState<string>('athlete')
  const [what, setWhat] = useState('picked')
  const tab = useMemo(() => crossTab(rows, by, what), [rows, by, what])
  const takeUp = useTakeUp()
  const withPeople = tab.groups.filter((g) => g.n > 0)
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-[12px] text-ink-2">Split the people by their answer to</span><Select id="split-by" label="Split by" className="w-full" value={by} onChange={setBy} options={SPLIT_BY.map((id) => ({ value: id as string, label: id === 'guide' ? 'Who showed them round' : stepById[id].ask }))} /></label>
        <label className="block"><span className="mb-1 block text-[12px] text-ink-2">and compare</span><Select id="compare-what" label="Compare" className="w-full" value={what} onChange={setWhat} options={COMPARE.filter((c) => c.id !== by).map((c) => ({ value: c.id, label: c.label }))} /></label>
      </div>
      <Note>A group here is only the people who gave the same answer to one question. It does not say what kind of person anyone is. Differences between small groups are often chance.{tab.unanswered > 0 && <> <span data-unanswered>{tab.unanswered} {tab.unanswered === 1 ? 'person' : 'people'} did not answer the question the split is by, and are in no group.</span></>}</Note>
      {!withPeople.length && <Empty title="Nobody has answered this question yet" />}
      <div className="grid gap-5 lg:grid-cols-2">
        {withPeople.map((g) => {
          const top = g.tally.filter((t) => t.count > 0).sort((a, b) => b.count - a.count).slice(0, 8)
          return (
            <Panel
              key={g.id} id={`group-${g.id}`} title={g.label}
              right={<><span data-group-n>{g.n} {g.n === 1 ? 'person' : 'people'}</span>{!g.few && top.length > 0 && <TakeUp id={`group-${g.id}`} onClick={() => takeUp(`${g.label}: ${top[0].label} most often (${tab.whatLabel.toLowerCase()})`, `Among the ${g.n} people who answered “${g.label}” to “${tab.byAsk}”: ${top.map((t) => `${t.label} ${t.count}`).join(' · ')}. A difference between groups this size can be chance.`, `research:${STUDY}:cross:${by}:${g.id}:${what}`, 'People grouped by their answer to one question; the other answer counted within each group.', [studyRef(), { type: 'question', id: by, label: tab.byAsk, value: g.label }, { type: 'question', id: what, label: tab.whatLabel }])} />}</>}
            >
              {g.few && <p className="mb-3 text-[12.5px] text-warn" data-few>Too few to read: {g.n} {g.n === 1 ? 'person' : 'people'}. The counts are shown, not shares.</p>}
              {top.length ? <Bars name={`${g.label}: ${tab.whatLabel}`} unit={g.few ? 'count' : 'percent'} max={g.few ? Math.max(g.answered, 1) : 100} rows={top.map((t) => ({ id: t.id, label: t.label, value: g.few ? t.count : t.share, n: g.few ? undefined : t.count }))} /> : <p className="text-[12.5px] text-ink-3">Nothing to compare from this group yet.</p>}
              {g.tally.filter((t) => t.count > 0).length > 8 && <p className="mt-2 text-[11.5px] text-ink-3">The eight most frequent are shown.</p>}
            </Panel>
          )
        })}
      </div>
    </>
  )
}

// ── Ideas ────────────────────────────────────────────────────────────────

const IDEA_KINDS: [id: string, label: string, test: (a: OpenAnswer) => boolean][] = [
  ['missing', 'A world they would want', (a) => a.stepId === 'missing'],
  ['wish', 'What they would like Aurathletics to do', (a) => a.stepId === 'wish'],
  ['reject', 'Why a world is not wanted', (a) => a.stepId === 'reject'],
  ['feel', 'Written inside a world', (a) => a.stepId.startsWith('feel.')],
]

function Ideas({ rows }: { rows: StoredResponse[] }) {
  const ideas = useMemo(() => ideasOf(rows), [rows])
  const words = useMemo(() => terms(ideas).slice(0, 30), [ideas])
  const [term, setTerm] = useState<string | null>(null)
  const takeUp = useTakeUp()
  const picked = words.find((w) => w.term === term) ?? null
  const has = (a: OpenAnswer) => !picked || (picked.responseIds.includes(a.responseId) && a.text.toLowerCase().replace(/[’']/g, '').includes(picked.term))
  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows])
  if (!ideas.length) return <Empty title="Nothing written yet">What people write about a world they would want, a wish, or why a world is not for them appears here, as they wrote it.</Empty>
  return (
    <>
      <Panel id="terms" title="Words that come back" right={<Pill tone="quiet">Word count, not an interpretation</Pill>} how="Words and two-word phrases found in the written answers of at least two different people. Common words are left out; nothing is merged or understood. The number is how many people used it. Touch one to read those answers.">
        {words.length ? (
          <div className="flex flex-wrap gap-1.5" data-terms>
            {words.map((w) => <button key={w.term} type="button" data-term={w.term} aria-pressed={term === w.term} onClick={() => setTerm(term === w.term ? null : w.term)} className={cx('rounded-full border px-2.5 py-1 text-[12.5px]', term === w.term ? 'border-line-strong bg-surface-3 text-ink' : 'border-line text-ink-2')}>{w.term} <span className="text-ink-3">{w.count}</span></button>)}
          </div>
        ) : <p className="text-[12.5px] text-ink-3">No word comes back in two people’s answers yet.</p>}
        {picked && <p className="mt-3 text-[12.5px] text-ink-2" data-term-on>Showing the answers of the {picked.count} people who wrote “{picked.term}”. <button type="button" className="underline underline-offset-2" onClick={() => setTerm(null)}>Show everything</button></p>}
      </Panel>
      {IDEA_KINDS.map(([id, label, test]) => {
        const list = ideas.filter((a) => test(a) && has(a))
        if (!list.length) return null
        return (
          <Panel key={id} id={`ideas-${id}`} title={label} right={<span>{list.length}</span>}>
            <Some items={list} noun="answers" render={(a) => {
              const r = byId.get(a.responseId)
              return <Quote key={`${a.responseId}${a.stepId}`} text={a.text} responseId={a.responseId} label={id === 'feel' ? a.ask : undefined} right={r && <TakeUp id={`idea-${a.responseId}-${a.stepId}`} onClick={() => takeUp(short(a.text, 90), `“${a.text}”\n\nWritten in answer to: ${a.ask}`, `research:${STUDY}:idea:${a.responseId}:${a.stepId}`, 'One participant’s own words.', [studyRef(), responseRef(r, a.text)])} />} />
            }} />
          </Panel>
        )
      })}
    </>
  )
}

// ── Responses ────────────────────────────────────────────────────────────

function Responses({ rows, tests }: { rows: StoredResponse[]; tests: StoredResponse[] }) {
  const navigate = useNavigate()
  const { contacts } = useResearch()
  const [filter, setFilter] = useState<'all' | 'done' | 'open' | 'invited'>('all')
  const invited = useMemo(() => new Set(contacts.filter((c) => c.invite).map((c) => c.participant_id)), [contacts])
  const named = useMemo(() => new Map(contacts.map((c) => [c.participant_id, c.name])), [contacts])
  const list = rows.filter((r) => (filter === 'done' ? r.status === 'completed' : filter === 'open' ? r.status !== 'completed' : filter === 'invited' ? invited.has(r.participant_id) : true))
  const columns: Column<StoredResponse>[] = [
    { id: 'when', head: 'Started', cell: (r) => <span className="whitespace-nowrap">{when(r.started_at)}</span>, sort: (r) => r.started_at },
    { id: 'status', head: 'Status', cell: (r) => (r.status === 'completed' ? <Pill tone="good">Finished</Pill> : <Pill tone="quiet">Stopped at {Math.min(r.step + 1, r.steps)} of {r.steps}</Pill>), sort: (r) => (r.status === 'completed' ? 1e6 : r.step) },
    { id: 'time', head: 'Time', align: 'right', hideOnPhone: true, cell: (r) => minutes(r.seconds), sort: (r) => r.seconds },
    { id: 'worlds', head: 'Worlds', cell: (r) => (r.picked.length ? <span className="text-ink-2">{r.picked.length} · {worldById[r.ranking[0] ?? r.picked[0]]?.name ?? r.picked[0]}{r.ranking.length > 1 ? ' first' : ''}</span> : <span className="text-ink-3">–</span>), sort: (r) => r.picked.length },
    { id: 'source', head: 'Source', hideOnPhone: true, cell: (r) => <span className="text-ink-2">{r.source || 'plain link'}</span>, sort: (r) => r.source ?? '' },
    { id: 'invited', head: 'Invited', cell: (r) => (invited.has(r.participant_id) ? <span data-invited>{named.get(r.participant_id) || 'Yes'}</span> : <span className="text-ink-3">Anonymous</span>), sort: (r) => (invited.has(r.participant_id) ? 1 : 0) },
  ]
  return (
    <>
      <Panel id="responses" title="Each response" right={<Select id="response-filter" label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: `All (${rows.length})` }, { value: 'done', label: 'Finished' }, { value: 'open', label: 'Not finished' }, { value: 'invited', label: 'Asked to be invited' }]} />}>
        <DataTable rows={list} columns={columns} rowKey={(r) => r.id} initial={{ id: 'when', dir: -1 }} onRow={(r) => navigate(responsePath(r.id))} empty={<Empty title="No response like this" />} />
        <p className="mt-3 text-[12px] text-ink-3">A response has no name unless the person asked to be invited. Touch one to read it whole.</p>
      </Panel>
      {tests.length > 0 && (
        <Panel id="tests" title="Your own test runs" right={<Pill tone="quiet">Not counted</Pill>}>
          <DataTable rows={tests} columns={columns.slice(0, 4)} rowKey={(r) => r.id} onRow={(r) => navigate(responsePath(r.id))} />
          <p className="mt-3 text-[12px] text-ink-3">Opened from “Try it yourself”. They are in no number on this page. Remove them under Share.</p>
        </Panel>
      )}
    </>
  )
}

// ── Share ────────────────────────────────────────────────────────────────

function Share({ tests }: { tests: number }) {
  const data = useResearch()
  const link = `${window.location.origin}${import.meta.env.BASE_URL}why`
  const [copied, setCopied] = useState(false)
  const [sure, setSure] = useState(false)
  const [said, setSaid] = useState<string | null>(null)
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2200) } catch { /* the address is on the page to copy by hand */ } }
  const save = (body: string, type: string, ext: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type }))
    a.download = `why-behind-movement-${new Date().toISOString().slice(0, 10)}${data.sample ? '-sample' : ''}.${ext}`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const json = () => save(JSON.stringify({ study: STUDY, exported: new Date().toISOString(), sample: data.sample, questions: STEPS.map((s) => ({ id: s.id, kind: s.kind, ask: s.ask, options: 'options' in s ? s.options : undefined })), worlds: WORLDS.map((w) => ({ id: w.id, name: w.name })), responses: data.responses, contacts: data.contacts }, null, 2), 'application/json', 'json')
  const remove = async () => { const error = await removeTests(); setSure(false); setSaid(error ? `Could not remove them: ${error}` : 'Your test runs are removed.') }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel id="link" title="The link to send">
        <div className="truncate rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 font-mono text-[13px]" data-link>{link}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button id="copy" kind="primary" onClick={() => void copy()}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy the link'}</Button>
          <a href={`${import.meta.env.BASE_URL}why?test`} target="_blank" rel="noreferrer" data-try className="pressable inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-3.5 text-[13px] font-medium"><ExternalLink size={14} />Try it yourself</a>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">Anyone can answer, with or without an account. Your own tries are marked as tests and are not counted. Put <span className="font-mono">?g=</span> and a word after the link to see where answers came from: <span className="font-mono">…/why?g=alumni</span>.</p>
      </Panel>
      <Panel id="qr" title="A code to scan" right="For a poster, or a screen">
        <div className="flex justify-center rounded-[10px] bg-white p-5"><QrCode value={link} size={200} /></div>
      </Panel>
      <Panel id="download" title="Take the responses with you" how="JSON holds everything as the server keeps it: the questions, every response with its test runs marked, and the people who asked to be invited. CSV is one line a response, the answers in words, for a spreadsheet; test runs are left out of it.">
        <div className="flex flex-wrap gap-2">
          <Button id="download-json" onClick={json} disabled={!data.responses.length}><Download size={14} />Download all (JSON)</Button>
          <Button id="download-csv" onClick={() => save(toCsv(counted(data.responses), data.contacts), 'text/csv', 'csv')} disabled={!counted(data.responses).length}><Download size={14} />Download as a table (CSV)</Button>
        </div>
        <p className="mt-3 text-[12.5px] text-ink-3">The files hold names and addresses of people who asked to be invited. Keep them where only you can read them.</p>
      </Panel>
      <Panel id="tests-remove" title="Your test runs">
        <p className="text-[13px] text-ink-2" data-tests-count>{tests ? `${tests} test ${tests === 1 ? 'run' : 'runs'} of yours ${tests === 1 ? 'is' : 'are'} stored. ${tests === 1 ? 'It is' : 'They are'} never counted.` : 'No test run of yours is stored.'}</p>
        {tests > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {sure ? <><Button id="remove-tests-sure" kind="danger" onClick={() => void remove()}><Trash2 size={14} />Yes, remove {tests}</Button><Button kind="quiet" onClick={() => setSure(false)}>Keep them</Button></> : <Button id="remove-tests" onClick={() => setSure(true)}><Trash2 size={14} />Remove my test runs</Button>}
          </div>
        )}
        {said && <p className="mt-2 text-[12.5px] text-ink-2" role="status" data-removed>{said}</p>}
        <p className="mt-3 text-[12px] text-ink-3">{data.sample ? 'In the sample world nothing is on a server: they only leave this screen.' : 'This deletes them from the server. Responses of participants are not touched.'}</p>
      </Panel>
    </div>
  )
}
