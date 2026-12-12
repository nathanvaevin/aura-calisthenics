/**
 * The hub about itself: where its numbers come from and whether each source can be read now, the database queries
 * behind the key statistics, how a change is kept safe, and what works today against what is only prepared.
 */
import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import queries from '../../../../supabase/queries/hub.sql?raw'
import { useHub } from '../data/hubStore'
import { loadPlatform, syncHub, useHubCloud } from '../data/hubCloud'
import { PROBLEMS, counted, useResearchData } from '../data/researchData'
import { useSnapshot } from '../data/useHubData'
import { CHECKS, live } from '../model/items'
import { Button, Note, Page, Panel, Pill } from '../ui'

/** The queries file, cut into its questions: a title, what it is for, and the SQL. */
export function parseQueries(sql: string): { title: string; use: string; sql: string }[] {
  return sql.split(/\n(?=-- \d+\. )/).slice(1).map((block) => {
    const lines = block.split('\n'), notes = lines.filter((l) => l.startsWith('--')).map((l) => l.replace(/^--\s?/, ''))
    return { title: notes[0].replace(/^\d+\.\s*/, ''), use: notes.slice(1).join(' '), sql: lines.filter((l) => !l.startsWith('--')).join('\n').trim() }
  })
}

const CLOUD: Record<string, [word: string, tone: 'good' | 'warn' | 'quiet', line: string]> = {
  ok: ['In step with the server', 'good', 'Your records are kept with your account and reach your other devices.'],
  unavailable: ['On this device only', 'warn', 'The database step for the hub (0021) has not been run on the live project. Until it is, your records stay on this device. They are sent once it has been run.'],
  local: ['On this device only', 'quiet', 'No admin account is signed in on this device, or this is the sample world. Records stay here.'],
  offline: ['Server not reached', 'warn', 'Your records are safe on this device and are sent when the server answers.'],
  denied: ['Refused by the server', 'warn', 'This account is not an admin on the server.'],
  idle: ['Not asked yet', 'quiet', ''],
}

/** What exists, honestly: working, prepared (the foundation is there, the feature is not), or for later. */
const STATE: [name: string, state: 'Works now' | 'Prepared' | 'Later', line: string][] = [
  ['Overview, athletes, analytics', 'Works now', 'Calculated from what your device holds of your athletes. Every number says how it is calculated.'],
  ['Research: The Why Behind Movement', 'Works now', 'Participants, completion, every answer, universes chosen and ranked, comparisons, each response whole.'],
  ['Campaigns, projects, tasks, milestones, decisions', 'Works now', 'With history. Kept on this device, and with your account once the database step 0021 is run.'],
  ['Experiments', 'Works now', 'A measurement before and after, with the cautions that belong to it. It does not divide athletes into groups by itself.'],
  ['Insights by fixed rules', 'Works now', 'Facts, patterns and recommendations, each with its evidence.'],
  ['Weekly overview', 'Works now', 'One week in eight questions, with your own notes.'],
  ['Registered accounts on the whole platform', 'Prepared', 'A count from the server. Needs the database step 0021.'],
  ['AI-assisted analysis', 'Prepared', 'A brief you copy to an AI and its ideas brought back as marked hypotheses. Asking an AI from inside the app needs a server that keeps a key: not built.'],
  ['A new research project', 'Prepared', 'The storage holds any study. The questions of a study are written in code for now.'],
  ['More coaches and organisations', 'Prepared', 'Every hub record has an owner; the access rules name the one place where a coach would be let in. Today the hub is for an admin.'],
  ['AI Coach Command Centre, automated athlete insights', 'Later', 'They would read the same measurements and write insights, never an athlete’s record.'],
  ['Messages, notifications, marketing campaigns', 'Later', 'A campaign already has an objective, participants and results; sending anything is not built.'],
  ['Revenue and subscriptions', 'Later', 'Nothing about payment is stored today.'],
  ['International expansion', 'Later', 'The app and the research are in English only.'],
]

export default function System() {
  const snap = useSnapshot()
  const cloud = useHubCloud()
  const research = useResearchData()
  const items = useHub((s) => s.items), dirty = useHub((s) => s.dirty), scope = useHub((s) => s.scope)
  const [copied, setCopied] = useState<number | null>(null)
  const list = useMemo(() => parseQueries(queries), [])
  useEffect(() => { void loadPlatform(); if (research.status === 'idle') void research.load(snap.sample) }, [research, snap.sample])
  const c = CLOUD[cloud.status] ?? CLOUD.idle
  const copy = async (i: number, sql: string) => { try { await navigator.clipboard.writeText(sql); setCopied(i); setTimeout(() => setCopied(null), 1500) } catch { /* The text can be selected by hand. */ } }

  return (
    <Page eyebrow="Improve" title="System" lead="Where the hub’s numbers come from, the database queries behind them, how a change is kept safe, and what works today.">
      <Panel id="sources" title="Where the numbers come from" right={<Button id="refresh" onClick={() => { void syncHub(); void loadPlatform(); void research.load(snap.sample) }}><RefreshCw size={14} />Read again</Button>}>
        <div className="space-y-3" data-sources>
          <Source id="athletes" name="Athletes, training, results, courses" word={snap.sample ? 'Sample world' : 'On this device'} tone={snap.sample ? 'warn' : 'good'}>
            {snap.athletes.length} athletes, {snap.logs.length} finished sessions, {snap.evidence.length} results, {snap.courses.length} courses. The hub reads what the app already keeps for you as their coach: everyone enrolled in your courses or taking part in your assessments. It never writes any of it.
          </Source>
          <Source id="research" name="Research responses" word={research.status === 'ok' ? (research.sample ? 'Sample responses' : 'Read from the server') : research.status === 'loading' || research.status === 'idle' ? 'Reading…' : 'Cannot be read'} tone={research.status === 'ok' ? (research.sample ? 'warn' : 'good') : 'warn'}>
            {research.status === 'ok' ? `${counted(research.responses).length} responses, ${research.contacts.length} asked to be invited${research.responses.length - counted(research.responses).length ? `, ${research.responses.length - counted(research.responses).length} test runs left out` : ''}. Kept apart from training, read only by an admin, never stored on this device.` : research.status in PROBLEMS ? PROBLEMS[research.status as keyof typeof PROBLEMS] : ''}
          </Source>
          <Source id="hub" name="The hub’s own records" word={c[0]} tone={c[1]}>
            {live(items).length} records{dirty.length ? `, ${dirty.length} changes still to send` : ''}. {c[2]}{cloud.syncedAt ? ` Last in step ${new Date(cloud.syncedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.` : ''}{scope === 'sample' ? ' These are the sample world’s records, kept apart from your own.' : ''}
          </Source>
          <Source id="platform" name="Counts of the whole platform" word={cloud.platformStatus === 'ok' ? 'Read from the server' : cloud.platformStatus === 'unavailable' ? 'Needs the database step' : cloud.platformStatus === 'local' ? 'No account here' : cloud.platformStatus === 'offline' ? 'Server not reached' : 'Not asked yet'} tone={cloud.platformStatus === 'ok' ? 'good' : 'quiet'}>
            {cloud.platform ? `${cloud.platform.accounts} accounts, ${cloud.platform.new_28d} new in four weeks, ${cloud.platform.trained_28d} trained in four weeks, ${cloud.platform.enrolled} enrolled, ${cloud.platform.coaches} with coach access. Counts only: no names.` : 'Accounts that are not in one of your courses are not on this device. A count of all of them comes from the server once the database step 0021 is run.'}
          </Source>
        </div>
      </Panel>

      <Panel id="queries" title="Database queries for key statistics" how="Read-only. Paste one into the SQL editor of the Aura project in Supabase and run it. None of them changes anything.">
        <Note>Run these in the <b className="font-medium text-ink">Aura</b> project (its address contains <span className="font-mono">kyecdnoayoqpvulceupv</span>), not in another project of yours.</Note>
        <div className="mt-3 space-y-2" data-queries>
          {list.map((q, i) => (
            <details key={i} data-query={i + 1} className="rounded-[10px] border border-line">
              <summary className="cursor-pointer list-none px-3 py-2.5 text-[13.5px]">{i + 1}. {q.title}<span className="mt-0.5 block text-[12px] text-ink-3">{q.use}</span></summary>
              <div className="border-t border-line p-3">
                <pre className="overflow-x-auto text-[11.5px] leading-relaxed whitespace-pre text-ink-2">{q.sql}</pre>
                <div className="mt-2"><Button id={`copy-query-${i + 1}`} onClick={() => copy(i, q.sql)}>{copied === i ? <Check size={14} /> : <Copy size={14} />}{copied === i ? 'Copied' : 'Copy'}</Button></div>
              </div>
            </details>
          ))}
        </div>
      </Panel>

      <Panel id="quality" title="How a change is kept safe">
        <p className="text-[13px] text-ink-2">These checks are part of normal development. A project in the hub lists them, so you can see that a change went through them. Nothing is published without your word.</p>
        <ol className="mt-3 space-y-2">{CHECKS.map(([id, label, tool]) => <li key={id} className="text-[13px]"><span className="font-medium">{label}</span><span className="block text-[12px] text-ink-3">{tool.replace(/`/g, '')}</span></li>)}</ol>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[10px] border border-line p-3"><div className="text-[13px] font-medium">The way back for the app</div><p className="mt-1 text-[12.5px] text-ink-2">Every version of the app is kept. If a published change is wrong, the version before it is published again. That takes a few minutes and loses no data.</p></div>
          <div className="rounded-[10px] border border-line p-3"><div className="text-[13px] font-medium">The way back for the data</div><p className="mt-1 text-[12.5px] text-ink-2">A database step only adds: it does not delete or rewrite what athletes stored. A copy of the whole database is a matter of your Supabase plan. Look under Database → Backups what yours keeps: this cannot be seen from the app.</p></div>
        </div>
      </Panel>

      <Panel id="state" title="What works now, and what is prepared">
        <div className="space-y-2.5" data-state>
          {STATE.map(([name, state, line]) => (
            <div key={name} className="flex items-start justify-between gap-3 border-t border-line/60 pt-2.5 first:border-t-0 first:pt-0">
              <span className="min-w-0 text-[13.5px]">{name}<span className="mt-0.5 block text-[12px] text-ink-3">{line}</span></span>
              <Pill tone={state === 'Works now' ? 'good' : state === 'Prepared' ? 'plain' : 'quiet'}>{state}</Pill>
            </div>
          ))}
        </div>
      </Panel>
    </Page>
  )
}

function Source({ id, name, word, tone, children }: { id: string; name: string; word: string; tone: 'good' | 'warn' | 'quiet'; children: React.ReactNode }) {
  return (
    <div data-source={id} className="flex items-start justify-between gap-3 border-t border-line/60 pt-3 first:border-t-0 first:pt-0">
      <span className="min-w-0 text-[13.5px]">{name}<span className="mt-0.5 block text-[12px] leading-relaxed text-ink-3">{children}</span></span>
      <Pill tone={tone}>{word}</Pill>
    </div>
  )
}
