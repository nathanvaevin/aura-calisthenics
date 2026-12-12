import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus } from 'lucide-react'
import { useHub } from '../data/hubStore'
import { useHubCloud } from '../data/hubCloud'
import { CAMPAIGN_TYPES, KINDS, PRIORITIES, byPriority, isOpen, ofKind, progressOf, statusOf, type CampaignData, type ExperimentData, type HubItem, type Kind } from '../model/items'
import { metricById } from '../model/metrics'
import { Button, Empty, Field, Note, Page, Panel, Pill, Select, TextArea, TextInput } from '../ui'

const LEAD: Partial<Record<Kind, string>> = {
  campaign: 'Something you run with athletes for a time: research, a challenge, a course launch. Each has its objective, who takes part, and what came of it.',
  project: 'A change to Aurathletics, followed from idea to result: planned, built, tested, released, measured, and then kept, improved or reversed.',
  experiment: 'A change tried on purpose. One measurement is taken before and the same one after, so you can see what moved.',
}
const FIRST: Partial<Record<Kind, [label: string, placeholder: string]>> = {
  campaign: ['What is it for?', 'To learn why athletes train, from 40 of them'],
  project: ['What should it achieve?', 'Athletes come back in the second week of a course'],
  experiment: ['What do you expect to happen?', 'A reminder on Sunday raises the share that trains in the week'],
}

/** A line under an item's name: what a glance should tell. */
function summaryOf(item: HubItem, items: HubItem[]): string {
  if (item.kind === 'campaign') { const d = item.data as CampaignData; return [CAMPAIGN_TYPES.find((t) => t[0] === d.type)?.[1], d.start && d.end ? `${d.start} to ${d.end}` : d.start ? `from ${d.start}` : null, d.objective].filter(Boolean).join(' · ') }
  if (item.kind === 'experiment') { const d = item.data as ExperimentData; return [d.metric ? `Measured by: ${metricById[d.metric]?.name ?? d.metric}` : 'No measurement chosen yet', d.hypothesis].filter(Boolean).join(' · ') }
  const p = progressOf(items, item.id)
  return [(item.data as { objective?: string }).objective, p.total ? `${p.done} of ${p.total} tasks done` : null].filter(Boolean).join(' · ')
}

export function ItemRow({ item, items, onOpen }: { item: HubItem; items: HubItem[]; onOpen: () => void }) {
  const line = summaryOf(item, items)
  return (
    <button onClick={onOpen} data-item={item.id} data-item-kind={item.kind} className="pressable flex w-full items-center gap-3 border-t border-line/60 px-1 py-3 text-left first:border-t-0">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{item.title || `Untitled ${KINDS[item.kind].name.toLowerCase()}`}</span>
        {line && <span className="mt-0.5 block truncate text-[12px] text-ink-3">{line}</span>}
      </span>
      {item.priority > 0 && <Pill tone={item.priority === 3 ? 'warn' : 'quiet'}>{PRIORITIES[item.priority]}</Pill>}
      {item.due && <span className="hidden shrink-0 text-[12px] text-ink-3 sm:inline">due {item.due}</span>}
      <Pill tone={isOpen(item) ? 'plain' : 'quiet'}>{statusOf(item).label}</Pill>
    </button>
  )
}

/** Campaigns, projects or experiments: the list, and the way to add one. */
export default function Items({ kind }: { kind: Kind }) {
  const navigate = useNavigate()
  const items = useHub((s) => s.items), create = useHub((s) => s.create)
  const cloud = useHubCloud((s) => s.status)
  const def = KINDS[kind]
  const [show, setShow] = useState<'open' | 'closed' | 'all'>('open')
  const [stage, setStage] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState(''), [first, setFirst] = useState('')
  const all = useMemo(() => ofKind(items, kind).sort(byPriority), [items, kind])
  const list = all.filter((i) => (stage ? i.status === stage : show === 'all' || isOpen(i) === (show === 'open')))
  const waiting = useMemo(() => (kind === 'project' ? ofKind(items, 'decision').filter(isOpen) : []), [items, kind])

  const add = () => {
    if (!title.trim()) return
    const key = kind === 'experiment' ? 'hypothesis' : 'objective'
    const id = create(kind, { title: title.trim(), data: first.trim() ? { [key]: first.trim() } : {} })
    setTitle(''); setFirst(''); setAdding(false)
    navigate(`/hub/item/${id}`)
  }

  return (
    <Page eyebrow="Improve" title={def.plural} lead={LEAD[kind]} actions={<Button kind="primary" id="new" onClick={() => setAdding(true)}><Plus size={15} />New {def.name.toLowerCase()}</Button>}>
      {cloud === 'unavailable' && <Note tone="warn">These records are kept on this device only: the database step for the hub (0021) has not been run yet. They are sent to your account once it has.</Note>}
      {cloud === 'local' && <Note>These records are kept on this device. Sign in as admin to keep them with your account.</Note>}

      {adding && (
        <Panel title={`New ${def.name.toLowerCase()}`} id="new-item">
          <form onSubmit={(e) => { e.preventDefault(); add() }} className="grid gap-3 lg:grid-cols-2">
            <Field label="Name"><TextInput id="new-title" value={title} onChange={setTitle} placeholder={kind === 'project' ? 'A reminder before each session' : kind === 'campaign' ? 'The Why Behind Movement' : 'Sunday reminder'} /></Field>
            <Field label={FIRST[kind]?.[0] ?? 'About'}><TextArea id="new-first" rows={1} value={first} onChange={setFirst} placeholder={FIRST[kind]?.[1]} /></Field>
            <div className="flex gap-2 lg:col-span-2"><Button kind="primary" type="submit" id="create" disabled={!title.trim()}>Create</Button><Button kind="quiet" onClick={() => setAdding(false)}>Cancel</Button></div>
          </form>
        </Panel>
      )}

      {kind === 'project' && all.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-stages aria-label="The improvement workflow">
          {def.statuses.map((s) => { const n = all.filter((i) => i.status === s.id).length; return (
            <button key={s.id} onClick={() => setStage(stage === s.id ? null : s.id)} data-stage={s.id} aria-pressed={stage === s.id} className={`pressable rounded-full border px-2.5 py-1 text-[12px] ${stage === s.id ? 'border-line-strong bg-surface-2 text-ink' : 'border-line text-ink-2'} ${n === 0 ? 'opacity-50' : ''}`}>{s.label} <span className="text-ink-3">{n}</span></button>
          ) })}
        </div>
      )}

      <Panel id="list" title={stage ? def.statuses.find((s) => s.id === stage)?.label : show === 'open' ? `Open ${def.plural.toLowerCase()}` : show === 'closed' ? `Closed ${def.plural.toLowerCase()}` : `All ${def.plural.toLowerCase()}`}
        right={!stage && <Select id="show" label="Show" value={show} onChange={setShow} options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'all', label: 'All' }]} />}>
        {list.length === 0
          ? <Empty title={all.length ? 'None in this view' : `No ${def.plural.toLowerCase()} yet`} action={!all.length && <Button id="new-empty" onClick={() => setAdding(true)}><Plus size={15} />New {def.name.toLowerCase()}</Button>}>{!all.length && def.line}</Empty>
          : list.map((i) => <ItemRow key={i.id} item={i} items={items} onOpen={() => navigate(`/hub/item/${i.id}`)} />)}
      </Panel>

      {waiting.length > 0 && (
        <Panel id="waiting" title="Decisions waiting for you">
          {waiting.sort(byPriority).map((i) => <ItemRow key={i.id} item={i} items={items} onOpen={() => navigate(`/hub/item/${i.id}`)} />)}
        </Panel>
      )}
    </Page>
  )
}
