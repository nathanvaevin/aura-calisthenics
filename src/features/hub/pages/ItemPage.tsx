/**
 * One record of the hub, whole: what it is, where it stands, what belongs to it, what it is linked to, and its
 * history. One page for every kind, with the parts a kind has. Fields save as they are left.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Check, Plus, Trash2, X } from 'lucide-react'
import { cx } from '@/lib/format'
import { historyOf, useHub } from '../data/hubStore'
import { counted, useResearchData } from '../data/researchData'
import { useSnapshot } from '../data/useHubData'
import { CAMPAIGN_TYPES, CHECKS, CONCLUSIONS, KINDS, PRIORITIES, byPriority, childrenOf, isOpen, linkedTo, live, statusOf, type CampaignData, type DecisionData, type ExperimentData, type HubItem, type InsightData, type Kind, type ProjectData } from '../model/items'
import { DEFAULT_DAYS, baselineOf, compare, dueOf, resultOf } from '../model/experiments'
import { METRICS, liveCourses, metricById } from '../model/metrics'
import { REF_WORD, refHref } from '../model/refs'
import { BASIS, show, type Group } from '../model/types'
import { BasisTag, Button, Field, Note, Page, Panel, Pill, Select, TextArea, TextInput } from '../ui'

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const SECTION: Partial<Record<Kind, string>> = { campaign: '/hub/campaigns', project: '/hub/projects', experiment: '/hub/experiments', insight: '/hub/insights', week: '/hub/week' }

/** A text field that keeps what is typed and saves it when it is left. */
function Saved({ value, onSave, area, placeholder, id, rows }: { value: string; onSave: (v: string) => void; area?: boolean; placeholder?: string; id?: string; rows?: number }) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const save = () => { if (v !== value) onSave(v) }
  return area ? <TextArea id={id} value={v} onChange={setV} onBlur={save} placeholder={placeholder} rows={rows ?? 3} /> : <TextInput id={id} value={v} onChange={setV} onBlur={save} placeholder={placeholder} />
}

export default function ItemPage() {
  const { itemId } = useParams()
  const navigate = useNavigate()
  const items = useHub((s) => s.items), links = useHub((s) => s.links), events = useHub((s) => s.events), scope = useHub((s) => s.scope)
  const { update, setData, remove, create, link, unlink, note } = useHub.getState()
  const item = useMemo(() => live(items).find((i) => i.id === itemId), [items, itemId])
  const [sure, setSure] = useState(false)
  const [text, setText] = useState('')
  const [linking, setLinking] = useState('')

  if (!scope) return null
  if (!item) return <Navigate to="/hub/projects" replace />
  if (item.kind === 'week') return <Navigate to="/hub/week" replace />

  const def = KINDS[item.kind]
  const parent = item.parentId ? live(items).find((i) => i.id === item.parentId) : undefined
  const back = parent ? `/hub/item/${parent.id}` : SECTION[item.kind] ?? '/hub'
  const linked = linkedTo(items, links, item.id)
  const history = historyOf(events, item.id)
  const data = item.data as Record<string, string | undefined>
  const set = (key: string) => (v: string) => setData(item.id, { [key]: v })
  const holds = item.kind === 'project' || item.kind === 'campaign'
  const others = live(items).filter((i) => i.id !== item.id && ['campaign', 'project', 'experiment', 'insight'].includes(i.kind) && !linked.some((l) => l.item.id === i.id)).sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title))

  /** Something made out of this record, joined to it, and opened. */
  const makeFrom = (kind: Kind, patch: Partial<HubItem>) => {
    const id = create(kind, patch, `Made from the ${def.name.toLowerCase()} “${item.title}”`)
    link(item.id, id)
    if (item.kind === 'insight' && item.status !== 'accepted') update(item.id, { status: 'accepted' }, `became a ${KINDS[kind].name.toLowerCase()}`)
    navigate(`/hub/item/${id}`)
  }

  return (
    <Page
      eyebrow={<Link to={back} data-back className="inline-flex items-center gap-1 hover:text-ink"><ArrowLeft size={12} />{parent ? parent.title || KINDS[parent.kind].name : def.plural}</Link>}
      title={<span data-item-title>{item.title || `Untitled ${def.name.toLowerCase()}`}</span>}
      actions={<><Pill>{def.name}</Pill><Pill tone={isOpen(item) ? 'plain' : 'quiet'}>{statusOf(item).label}</Pill></>}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <div className="min-w-0 space-y-5">
          <Panel id="about">
            <div className="grid gap-3">
              <Field label="Name"><Saved id="title" value={item.title} onSave={(title) => update(item.id, { title })} /></Field>
              {item.kind === 'insight' && <InsightHead item={item} />}
              {item.kind === 'campaign' && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Kind of campaign"><Select id="type" label="Kind of campaign" className="w-full" value={data.type ?? 'other'} onChange={set('type')} options={CAMPAIGN_TYPES.map(([value, label]) => ({ value, label }))} /></Field>
                    <Field label="Starts"><TextInput id="start" type="date" value={data.start ?? ''} onChange={set('start')} /></Field>
                    <Field label="Ends"><TextInput id="end" type="date" value={data.end ?? ''} onChange={set('end')} /></Field>
                  </div>
                  <Field label="Objective"><Saved id="objective" area rows={2} value={data.objective ?? ''} onSave={set('objective')} placeholder="What it is for, in one or two sentences" /></Field>
                  <Field label="Who takes part"><Saved id="who" value={data.who ?? ''} onSave={set('who')} placeholder="The 40 athletes of the four courses" /></Field>
                </>
              )}
              {item.kind === 'project' && <Field label="Objective"><Saved id="objective" area rows={2} value={data.objective ?? ''} onSave={set('objective')} placeholder="What it should achieve, so that you can tell later whether it did" /></Field>}
              {item.kind === 'decision' && <Field label="The choices"><Saved id="options" area rows={2} value={data.options ?? ''} onSave={set('options')} placeholder="What there is to choose between" /></Field>}
              <Field label={item.kind === 'insight' ? 'What was noticed' : 'Description'}><Saved id="body" area rows={item.kind === 'task' ? 2 : 4} value={item.body} onSave={(body) => update(item.id, { body })} /></Field>
            </div>
          </Panel>

          {item.kind === 'insight' && <InsightEvidence item={item} onMake={makeFrom} />}
          {item.kind === 'experiment' && <Experiment item={item} />}
          {item.kind === 'campaign' && <CampaignData_ item={item} />}
          {item.kind === 'decision' && <Decision item={item} />}

          {holds && <Children parent={item} kind="task" title="Tasks" placeholder="Add a task" />}
          {item.kind === 'project' && <Children parent={item} kind="milestone" title="Milestones" placeholder="Add a milestone" dated />}
          {holds && <Children parent={item} kind="decision" title="Decisions" placeholder="Add a decision that waits for you" />}
          {item.kind === 'project' && <Checks item={item} />}
          {(item.kind === 'project' || item.kind === 'campaign') && (
            <Panel id="result" title={item.kind === 'project' ? 'Result' : 'Results'}>
              <Saved id="result" area rows={3} value={(item.kind === 'project' ? data.result : data.results) ?? ''} onSave={set(item.kind === 'project' ? 'result' : 'results')} placeholder={item.kind === 'project' ? 'What came of it, once it is measured. Was it kept, improved or reversed, and why?' : 'What came of it'} />
            </Panel>
          )}

          <Panel id="history" title="History" right={`${history.length} ${history.length === 1 ? 'entry' : 'entries'}`}>
            <form onSubmit={(e) => { e.preventDefault(); note(item.id, text); setText('') }} className="mb-3 flex gap-2">
              <div className="min-w-0 flex-1"><TextInput id="note" value={text} onChange={setText} placeholder="Add a note to the history" /></div>
              <Button type="submit" id="add-note" disabled={!text.trim()}>Add</Button>
            </form>
            <ol className="space-y-2" data-history>
              {history.slice().reverse().map((e) => (
                <li key={e.id} data-event={e.type} className="flex gap-3 text-[12.5px]">
                  <span className="w-[92px] shrink-0 text-ink-3" style={{ fontVariantNumeric: 'tabular-nums' }}>{when(e.at)}</span>
                  <span className={cx('min-w-0', e.type === 'note' ? 'text-ink' : 'text-ink-2')}>{e.text}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel id="state" title="Where it stands">
            <div className="grid gap-3">
              <Field label="Status" hint={item.kind === 'project' ? 'The steps of an improvement: an idea is planned, built, tested, released and measured. Then it is kept, improved or reversed.' : undefined}>
                <Select id="status" label="Status" className="w-full" value={item.status} onChange={(status) => update(item.id, { status })} options={def.statuses.map((s) => ({ value: s.id, label: s.label }))} />
              </Field>
              {item.kind !== 'insight' && <Field label="Priority"><Select id="priority" label="Priority" className="w-full" value={String(item.priority)} onChange={(p) => update(item.id, { priority: Number(p) })} options={PRIORITIES.map((label, i) => ({ value: String(i), label }))} /></Field>}
              {item.kind !== 'insight' && item.kind !== 'campaign' && <Field label="Due"><TextInput id="due" type="date" value={item.due ?? ''} onChange={(due) => update(item.id, { due: due || null })} /></Field>}
              <p className="text-[11.5px] text-ink-3">Made {when(item.createdAt)} · changed {when(item.updatedAt)}</p>
            </div>
          </Panel>

          <Panel id="links" title="Linked to">
            {linked.length === 0 && <p className="mb-3 text-[12.5px] text-ink-3">Nothing yet. A link says two records belong together: an insight and the project it became, a project and its experiment.</p>}
            <div className="space-y-1.5">
              {linked.map(({ item: o, link: l, dir }) => (
                <div key={l.id} className="flex items-center gap-2" data-linked={o.id}>
                  <Link to={`/hub/item/${o.id}`} className="min-w-0 flex-1 rounded-[8px] border border-line px-2.5 py-2 hover:border-line-strong">
                    <span className="block font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">{KINDS[o.kind].name}{l.rel === 'from' ? (dir === 'to' ? ' · came from this' : ' · this came from it') : ''}</span>
                    <span className="block truncate text-[13px]">{o.title || 'Untitled'}</span>
                  </Link>
                  <button onClick={() => unlink(l.id)} aria-label="Remove this link" className="pressable grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 hover:text-ink"><X size={14} /></button>
                </div>
              ))}
            </div>
            {others.length > 0 && (
              <div className="mt-3 flex gap-2">
                <Select id="link-to" label="Link to" className="min-w-0 flex-1" value={linking} onChange={setLinking} options={[{ value: '', label: 'Link to…' }, ...others.map((o) => ({ value: o.id, label: `${KINDS[o.kind].name}: ${o.title || 'Untitled'}` }))]} />
                <Button id="link" disabled={!linking} onClick={() => { link(item.id, linking, 'related'); setLinking('') }}>Link</Button>
              </div>
            )}
            {item.kind === 'project' && <div className="mt-3"><Button id="make-experiment" onClick={() => makeFrom('experiment', { title: `Does “${item.title}” work?`, data: { problem: data.objective ?? '' } })}><Plus size={14} />Experiment for this project</Button></div>}
          </Panel>

          <div className="flex justify-end">
            {sure
              ? <span className="flex items-center gap-2 text-[12.5px] text-ink-2">Remove it{holds ? ' and what belongs to it' : ''}?<Button kind="danger" id="remove-sure" onClick={() => { remove(item.id); navigate(back) }}>Remove</Button><Button kind="quiet" onClick={() => setSure(false)}>Keep</Button></span>
              : <Button kind="quiet" id="remove" onClick={() => setSure(true)}><Trash2 size={14} />Remove</Button>}
          </div>
        </div>
      </div>
    </Page>
  )
}

// ── Tasks, milestones and decisions of a project or campaign ─────────────

function Children({ parent, kind, title, placeholder, dated }: { parent: HubItem; kind: 'task' | 'milestone' | 'decision'; title: string; placeholder: string; dated?: boolean }) {
  const items = useHub((s) => s.items)
  const { create, update } = useHub.getState()
  const [text, setText] = useState(''), [due, setDue] = useState('')
  const list = childrenOf(items, parent.id, kind).sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || byPriority(a, b))
  const doneId = kind === 'task' ? 'done' : kind === 'milestone' ? 'reached' : 'decided', openId = KINDS[kind].statuses[0].id
  const open = list.filter(isOpen).length
  return (
    <Panel id={`${kind}s`} title={title} right={list.length ? `${list.length - open} of ${list.length} ${kind === 'task' ? 'done' : kind === 'milestone' ? 'reached' : 'decided'}` : undefined}>
      <div data-children={kind}>
        {list.map((c) => (
          <div key={c.id} data-child={c.id} data-status={c.status} className="flex items-center gap-2.5 border-t border-line/60 py-2 first:border-t-0">
            {kind !== 'decision' && (
              <button onClick={() => update(c.id, { status: c.status === doneId ? openId : doneId })} aria-label={c.status === doneId ? 'Mark as open' : `Mark as ${doneId}`} aria-pressed={c.status === doneId} data-toggle className={cx('pressable grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border', c.status === doneId ? 'border-good bg-good/20 text-good' : 'border-line-strong text-transparent')}><Check size={13} /></button>
            )}
            <Link to={`/hub/item/${c.id}`} className={cx('min-w-0 flex-1 truncate text-[13.5px] hover:underline', !isOpen(c) && 'text-ink-3 line-through')}>{c.title || 'Untitled'}</Link>
            {c.due && <span className="shrink-0 text-[11.5px] text-ink-3">{c.due}</span>}
            {c.priority > 1 && <Pill tone={c.priority === 3 ? 'warn' : 'quiet'}>{PRIORITIES[c.priority]}</Pill>}
            {kind === 'decision' && <Pill tone={isOpen(c) ? 'warn' : 'quiet'}>{statusOf(c).label}</Pill>}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; create(kind, { title: text.trim(), parentId: parent.id, due: due || null }); setText(''); setDue('') }} className={cx('flex gap-2', list.length > 0 && 'mt-2.5')}>
        <div className="min-w-0 flex-1"><TextInput id={`add-${kind}`} value={text} onChange={setText} placeholder={placeholder} /></div>
        {dated && <div className="w-[140px] shrink-0"><TextInput id={`add-${kind}-due`} type="date" value={due} onChange={setDue} /></div>}
        <Button type="submit" id={`add-${kind}-go`} disabled={!text.trim()}><Plus size={14} />Add</Button>
      </form>
    </Panel>
  )
}

/** The checks a change passes on its way out. They name the project's real tools; ticking one is the owner's word. */
function Checks({ item }: { item: HubItem }) {
  const checks = (item.data as ProjectData).checks ?? {}
  const { setData } = useHub.getState()
  const done = CHECKS.filter(([id]) => checks[id]).length
  return (
    <Panel id="checks" title="Before and after release" right={`${done} of ${CHECKS.length}`} how="These are the checks every change goes through in normal development. Nothing new is run from here: the hub records that they were done.">
      <div className="space-y-2">
        {CHECKS.map(([id, label, tool]) => (
          <label key={id} className="flex cursor-pointer items-start gap-2.5" data-check={id}>
            <input type="checkbox" checked={!!checks[id]} onChange={(e) => setData(item.id, { checks: { ...checks, [id]: e.target.checked } }, `${e.target.checked ? 'Checked' : 'Unchecked'}: ${label}`)} className="mt-[3px] h-4 w-4 shrink-0 accent-[var(--good)]" />
            <span className="text-[13px]">{label}<span className="block text-[11.5px] text-ink-3">{tool.replace(/`/g, '')}</span></span>
          </label>
        ))}
      </div>
    </Panel>
  )
}

function Decision({ item }: { item: HubItem }) {
  const d = item.data as DecisionData
  const { update } = useHub.getState()
  const [v, setV] = useState(d.decided ?? '')
  useEffect(() => setV(d.decided ?? ''), [d.decided])
  return (
    <Panel id="decision" title={item.status === 'decided' ? 'Decided' : 'Your decision'}>
      <TextArea id="decided" rows={2} value={v} onChange={setV} placeholder="What you decided, and why" />
      <div className="mt-2.5 flex items-center gap-3">
        <Button kind="primary" id="decide" disabled={!v.trim()} onClick={() => update(item.id, { status: 'decided', data: { ...item.data, decided: v.trim(), decidedAt: new Date().toISOString() } }, v.trim())}>{item.status === 'decided' ? 'Change the decision' : 'Decide'}</Button>
        {d.decidedAt && <span className="text-[12px] text-ink-3">Decided {when(d.decidedAt)}</span>}
      </div>
    </Panel>
  )
}

// ── A campaign's numbers ─────────────────────────────────────────────────

function CampaignData_({ item }: { item: HubItem }) {
  const d = item.data as CampaignData
  const snap = useSnapshot()
  const { setData } = useHub.getState()
  const research = useResearchData()
  useEffect(() => { if (d.study && research.status === 'idle') void research.load(snap.sample) }, [d.study, research, snap.sample])
  const rows = counted(research.responses), done = rows.filter((r) => r.status === 'completed').length
  const course = snap.courses.find((c) => c.id === d.courseId)
  const enrolled = course ? snap.enrollments.filter((e) => e.courseId === course.id).length : 0
  return (
    <Panel id="campaign-data" title="Related data" how="A campaign can show live numbers of a research project or a course. They are read where they live; nothing is copied into the campaign.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Research project"><Select id="study" label="Research project" className="w-full" value={d.study ?? ''} onChange={(study) => setData(item.id, { study })} options={[{ value: '', label: 'None' }, { value: 'why-1', label: 'The Why Behind Movement' }]} /></Field>
        <Field label="Course"><Select id="course" label="Course" className="w-full" value={d.courseId ?? ''} onChange={(courseId) => setData(item.id, { courseId })} options={[{ value: '', label: 'None' }, ...liveCourses(snap).map((c) => ({ value: c.id, label: c.title }))]} /></Field>
      </div>
      {d.study && (
        <Link to={`/hub/research/${d.study}`} data-campaign-study className="mt-3 flex items-center justify-between gap-3 rounded-[10px] border border-line px-3 py-2.5 hover:border-line-strong">
          <span className="text-[13px]">The Why Behind Movement<span className="block text-[11.5px] text-ink-3">{research.status === 'ok' ? `${rows.length} started · ${done} finished${rows.length ? ` · ${Math.round((100 * done) / rows.length)}% completion` : ''}${research.sample ? ' · sample' : ''}` : research.status === 'loading' || research.status === 'idle' ? 'Reading…' : 'Responses cannot be read right now: open the research page to see why.'}</span></span>
          <BasisTag basis="research" />
        </Link>
      )}
      {course && (
        <Link to={`/hub/analytics?group=course:${course.id}`} className="mt-2 flex items-center justify-between gap-3 rounded-[10px] border border-line px-3 py-2.5 hover:border-line-strong">
          <span className="text-[13px]">{course.title}<span className="block text-[11.5px] text-ink-3">{enrolled} enrolled · {course.status}</span></span>
          <BasisTag basis="measured" />
        </Link>
      )}
    </Panel>
  )
}

// ── An insight: how it is known, and what it rests on ────────────────────

function InsightHead({ item }: { item: HubItem }) {
  const d = item.data as InsightData
  const basis = d.basis ?? 'hypothesis'
  return (
    <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2" data-insight-basis={basis}>
      <BasisTag basis={basis} />
      <span>{BASIS[basis].line}</span>
      {d.source === 'ai' && <Pill tone="warn">Proposed by an AI</Pill>}
      {d.source === 'own' && <Pill tone="quiet">Your own note</Pill>}
    </div>
  )
}

function InsightEvidence({ item, onMake }: { item: HubItem; onMake: (kind: Kind, patch: Partial<HubItem>) => void }) {
  const d = item.data as InsightData
  const refs = d.refs ?? []
  return (
    <>
      <Panel id="evidence" title="The evidence it rests on" right={`${refs.length} ${refs.length === 1 ? 'source' : 'sources'}`}>
        {d.how && <p className="mb-3 text-[12.5px] text-ink-2">{d.how}</p>}
        {refs.length === 0
          ? <Note tone="warn">This insight names no source. Treat it as an idea, not as a finding.</Note>
          : <div className="space-y-1.5" data-refs>{refs.map((r, i) => { const to = refHref(r); const inner = (<><span className="block font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">{REF_WORD[r.type]}{r.at ? ` · ${r.at}` : ''}</span><span className="block text-[13px]">{r.label}</span>{r.value && <span className="block text-[12px] text-ink-2">{r.value}</span>}</>); return to ? <Link key={i} to={to} data-ref={r.type} className="block rounded-[8px] border border-line px-2.5 py-2 hover:border-line-strong">{inner}</Link> : <div key={i} data-ref={r.type} className="rounded-[8px] border border-line px-2.5 py-2">{inner}</div> })}</div>}
        <p className="mt-3 text-[11.5px] text-ink-3">The figures are as they were when this was noted. Open a source to see it as it is now.</p>
      </Panel>
      <Panel id="act" title="Turn it into work" how="Nothing changes in the app from here. A project, a task or an experiment is a record of what you intend to do; the change itself is made and published in the usual way, on your word.">
        <div className="flex flex-wrap gap-2">
          <Button kind="primary" id="make-project" onClick={() => onMake('project', { title: item.title, data: { objective: item.body } })}><Plus size={14} />Project</Button>
          <Button id="make-experiment" onClick={() => onMake('experiment', { title: item.title, data: { problem: item.body || item.title } })}><Plus size={14} />Experiment</Button>
          <Button id="make-decision" onClick={() => onMake('decision', { title: item.title, body: item.body })}><Plus size={14} />Decision for you</Button>
        </div>
      </Panel>
    </>
  )
}

// ── An experiment: before, after, and what it can and cannot say ─────────

function Experiment({ item }: { item: HubItem }) {
  const d = item.data as ExperimentData
  const snap = useSnapshot()
  const { setData, update, note } = useHub.getState()
  const set = (key: string) => (v: string) => setData(item.id, { [key]: v })
  const def = metricById[d.metric ?? '']
  const due = dueOf(d, snap.now), cmp = compare(d, snap.now)
  const locked = !!d.baseline
  const start = () => {
    const baseline = baselineOf(snap, d)
    update(item.id, { status: 'running', data: { ...item.data, metric: d.metric ?? 'active', target: d.target ?? 'all', days: d.days ?? DEFAULT_DAYS, baseline, startedAt: snap.now.toISOString(), result: null } }, `Starting measurement: ${metricById[baseline.metric]?.name} ${show(baseline.measure.value, metricById[baseline.metric]?.unit ?? 'count')} (n ${baseline.measure.n})`)
  }
  const measureNow = () => {
    const result = resultOf(snap, d)
    if (!result) return
    update(item.id, { status: 'measured', data: { ...item.data, result } })
    note(item.id, `Result measured: ${def?.name} ${show(result.measure.value, def?.unit ?? 'count')} (n ${result.measure.n})${due && due.daysLeft > 0 ? `, ${due.daysLeft} days before the period was over` : ''}`, 'measured')
  }
  return (
    <>
      <Panel id="design" title="The experiment">
        <div className="grid gap-3">
          <Field label="Problem or opportunity"><Saved id="problem" area rows={2} value={d.problem ?? ''} onSave={set('problem')} placeholder="What you saw that made you want to try something" /></Field>
          <Field label="Hypothesis" hint="What you expect, said so that it can turn out wrong."><Saved id="hypothesis" area rows={2} value={d.hypothesis ?? ''} onSave={set('hypothesis')} placeholder="If we do this, that number goes up" /></Field>
          <Field label="Proposed change"><Saved id="change" area rows={2} value={d.change ?? ''} onSave={set('change')} placeholder="What will be different, and for whom" /></Field>
        </div>
      </Panel>

      <Panel id="measurement" title="How it is measured" how="One measurement, taken over the same number of days before the change and after it. Choose it before you start: it cannot be changed once the starting measurement is taken.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Success measurement"><Select id="metric" label="Success measurement" className="w-full" value={d.metric ?? 'active'} onChange={(metric) => !locked && setData(item.id, { metric })} options={METRICS.map((m) => ({ value: m.id, label: m.name }))} /></Field>
          <Field label="Target group"><Select<Group> id="target" label="Target group" className="w-full" value={d.target ?? 'all'} onChange={(target) => !locked && setData(item.id, { target })} options={[{ value: 'all', label: 'All athletes' }, ...liveCourses(snap).map((c) => ({ value: `course:${c.id}` as Group, label: c.title }))]} /></Field>
          <Field label="Days before and after"><Select id="days" label="Days" className="w-full" value={String(d.days ?? DEFAULT_DAYS)} onChange={(v) => !locked && setData(item.id, { days: Number(v) })} options={[7, 14, 28, 56].map((n) => ({ value: String(n), label: `${n} days` }))} /></Field>
        </div>
        <p className="mt-2.5 text-[12px] text-ink-3" data-metric-how>{(def ?? metricById.active).how}</p>
        {locked && <p className="mt-1.5 text-[12px] text-ink-3">Fixed since the starting measurement was taken.</p>}
      </Panel>

      <Panel id="readings" title="Before and after">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[10px] border border-line p-3" data-reading="baseline">
            <div className="font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">Starting measurement</div>
            {d.baseline ? <><div className="mt-1 text-[22px] font-medium" data-value>{show(d.baseline.measure.value, def?.unit ?? 'count')}</div><div className="text-[11.5px] text-ink-3">{cmp?.before.replace(/^[^(]*\(/, '').replace(/\)$/, '') ?? ''} · n {d.baseline.measure.n}{d.baseline.measure.note ? ` · ${d.baseline.measure.note}` : ''}</div></> : <p className="mt-1 text-[12.5px] text-ink-3">Not taken yet. Take it on the day the change is made: it measures the {d.days ?? DEFAULT_DAYS} days before.</p>}
          </div>
          <div className="rounded-[10px] border border-line p-3" data-reading="result">
            <div className="font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">Result</div>
            {d.result ? <><div className="mt-1 text-[22px] font-medium" data-value>{show(d.result.measure.value, def?.unit ?? 'count')}</div><div className="text-[11.5px] text-ink-3">{cmp?.after.replace(/^[^(]*\(/, '').replace(/\)$/, '') ?? ''} · n {d.result.measure.n}{d.result.measure.note ? ` · ${d.result.measure.note}` : ''}</div></> : <p className="mt-1 text-[12.5px] text-ink-3">{due ? (due.daysLeft > 0 ? `The period after ends in ${due.daysLeft} ${due.daysLeft === 1 ? 'day' : 'days'}.` : 'The period after is over: it can be measured.') : 'Measured after the change has run.'}</p>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!d.baseline && <Button kind="primary" id="take-baseline" onClick={start}>Take the starting measurement and start</Button>}
          {d.baseline && <Button kind={d.result ? 'plain' : 'primary'} id="take-result" onClick={measureNow}>{d.result ? 'Measure again' : due && due.daysLeft > 0 ? 'Measure now, before the period is over' : 'Measure the result'}</Button>}
        </div>
        {cmp && (
          <div className="mt-4 rounded-[10px] border border-line bg-surface-2 p-3" data-comparison>
            <p className="text-[14px] font-medium">{cmp.says}</p>
            <ul className="mt-2 space-y-1">{cmp.cautions.map((c, i) => <li key={i} className="text-[12.5px] text-ink-2">{c}</li>)}</ul>
          </div>
        )}
      </Panel>

      <Panel id="conclusion" title="Conclusion">
        {!d.result && <p className="mb-3 text-[12.5px] text-ink-3">Decide once there is a result.</p>}
        <div className="grid gap-3">
          <Field label="What you decide"><Select id="conclusion" label="Conclusion" className="w-full sm:w-[320px]" value={d.conclusion ?? ''} onChange={(conclusion) => update(item.id, { status: conclusion ? 'concluded' : item.status, data: { ...item.data, conclusion: conclusion || null } }, conclusion ? `Conclusion: ${CONCLUSIONS.find((c) => c[0] === conclusion)?.[1]}` : undefined)} options={[{ value: '', label: 'Not decided' }, ...CONCLUSIONS.map(([value, label]) => ({ value, label }))]} /></Field>
          <Field label="What you learned"><Saved id="learned" area rows={3} value={d.learned ?? ''} onSave={set('learned')} placeholder="In your own words. It appears in the weekly overview." /></Field>
        </div>
      </Panel>
    </>
  )
}
