/**
 * One participant's complete response (the owner's fifth brief, §5): every question in the study's order, in their
 * words, then the worlds. Anonymous unless the person asked to be invited; joined to an account only when they said
 * which account is theirs.
 */
import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { STUDY } from '@/features/research/study'
import { PROBLEMS, useResearch } from '../data/researchData'
import { minutes, responseView, type StepState } from '../model/research'
import { BasisTag, Button, Empty, Note, Page, Panel, Pill } from '../ui'
import { STUDIES, TakeUp, responsePath, responseRef, useTakeUp, when } from './ResearchProject'

const STATE: Record<Exclude<StepState, 'answered'>, string> = { skipped: 'Skipped', stopped: 'Stopped here', 'not reached': 'Not reached', 'not shown': 'Not shown: no world to go into' }

export default function ResponsePage() {
  const { study, responseId } = useParams()
  const navigate = useNavigate()
  const data = useResearch()
  const takeUp = useTakeUp()
  const at = data.responses.findIndex((r) => r.id === responseId)
  const row = at >= 0 ? data.responses[at] : null
  const contact = row ? data.contacts.find((c) => c.participant_id === row.participant_id) ?? null : null
  const view = useMemo(() => (row ? responseView(row, contact) : null), [row, contact])
  const back = <Link to={`/hub/research/${STUDY}?tab=responses`} data-back className="inline-flex items-center gap-1 text-ink-3 hover:text-ink"><ArrowLeft size={12} />{STUDIES[STUDY].name}</Link>
  const problem = data.status === 'off' || data.status === 'missing' || data.status === 'denied' || data.status === 'offline' ? data.status : null

  if (study !== STUDY || !row || !view) {
    return (
      <Page eyebrow={back} title="Response">
        {problem ? <div data-problem={problem} role="status"><Note tone="warn">{PROBLEMS[problem]}</Note></div> : data.status === 'ok' ? <Empty title="This response is not here">It may have been deleted by the person who gave it.</Empty> : <p className="text-[13px] text-ink-3">Reading the response…</p>}
      </Page>
    )
  }
  const newer = data.responses[at - 1], older = data.responses[at + 1]
  const test = row.source === 'test'
  return (
    <Page
      eyebrow={back}
      title={contact?.name || 'Anonymous response'}
      lead={`Started ${when(row.started_at)} · ${row.status === 'completed' ? `finished in ${minutes(row.seconds)}` : `stopped at step ${Math.min(row.step + 1, view.stepsTotal)} of ${view.stepsTotal}`}`}
      actions={<>
        <Button id="newer" onClick={() => newer && navigate(responsePath(newer.id))} disabled={!newer} title="The response after this one"><ChevronLeft size={15} />Newer</Button>
        <Button id="older" onClick={() => older && navigate(responsePath(older.id))} disabled={!older} title="The response before this one">Older<ChevronRight size={15} /></Button>
      </>}
    >
      <div className="flex flex-wrap items-center gap-2" data-response-head>
        <BasisTag basis="research" />
        {row.status === 'completed' ? <Pill tone="good">Finished</Pill> : <Pill tone="quiet">Not finished</Pill>}
        {data.sample && <span data-sample-responses><Pill tone="warn">Made up</Pill></span>}
        {test && <Pill tone="warn">Your own test run: not counted</Pill>}
        <span className="text-[12px] text-ink-3">{at + 1} of {data.responses.length}, newest first</span>
        <span className="ml-auto"><TakeUp id="response" onClick={() => takeUp(`A response of ${when(row.started_at)}`, 'Taken up to look at again. Its answers are in the research project, as they were given.', `research:${STUDY}:response:${row.id}`, 'One participant’s complete response.', [{ type: 'study', id: STUDY, label: STUDIES[STUDY].name }, responseRef(row)])} /></span>
      </div>

      <Panel id="who" title="Who">
        {view.contact?.invite ? (
          <div className="space-y-1 text-[13.5px]" data-contact>
            <p>Asked to be invited: <b className="font-medium">{view.contact.name || 'no name given'}</b>{view.contact.email && <> · <a className="underline underline-offset-2" href={`mailto:${view.contact.email}`}>{view.contact.email}</a></>}</p>
            {view.contact.athleteId
              ? <p className="text-ink-2">This person chose to say which account is theirs. <Link to={`/hub/athletes/${view.contact.athleteId}`} data-athlete-link className="underline underline-offset-2">Open the athlete</Link></p>
              : <p className="text-ink-3">They did not say which account is theirs, so this response is joined to no athlete.</p>}
          </div>
        ) : <p className="text-[13.5px] text-ink-2" data-anonymous>Anonymous. This person left no name, so nothing joins this response to anyone.</p>}
      </Panel>

      <Panel id="answers" title="Every question, in order" right="In their words">
        <ol className="space-y-4" data-answers>
          {view.steps.map((s, i) => (
            <li key={s.stepId} data-step={s.stepId} data-state={s.state}>
              <div className="text-[12px] text-ink-3">{i + 1}. {s.ask}</div>
              {s.state === 'answered' ? <div className="mt-0.5 text-[14px] leading-relaxed whitespace-pre-wrap text-ink">{s.inWords}</div> : <div className="mt-1"><Pill tone="quiet">{STATE[s.state]}</Pill></div>}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel id="worlds" title="The worlds">
        {view.worlds.length ? (
          <div className="space-y-2.5" data-worlds>
            {view.worlds.map((w) => (
              <div key={w.id} className="rounded-[10px] border border-line bg-surface-2 px-3.5 py-2.5" data-world={w.id}>
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[14px] font-medium">{w.name}</span><span className="flex items-center gap-1.5">{w.rank !== null && <Pill>{w.rank === 1 ? 'Put first' : `Place ${w.rank}`}</Pill>}{w.feeling ? <Pill tone={w.feeling === 'Not for me' ? 'quiet' : 'good'}>{w.feeling}</Pill> : <Pill tone="quiet">No reaction given</Pill>}</span></div>
                {w.note && <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink">“{w.note}”</p>}
              </div>
            ))}
          </div>
        ) : <p className="text-[13px] text-ink-3">No world was chosen.</p>}
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2">
          <Line label="A world of their own">{view.blend ? `The place of ${view.blend.place}, the light of ${view.blend.aura}` : '–'}</Line>
          <Line label="Would not want">{view.rejected.length ? view.rejected.join(', ') : '–'}{view.rejectNote && <> · “{view.rejectNote}”</>}</Line>
          <Line label="Shown round by">{view.guide ?? '–'}{view.seen ? ` · saw: ${view.seen.toLowerCase()}` : ''}</Line>
          <Line label="The order the worlds were shown in">{view.order.length ? view.order.join(', ') : '–'}</Line>
        </dl>
      </Panel>

      <Panel id="about" title="About this response">
        <dl className="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2">
          <Line label="Agreed to">{view.consentVersion} · {when(view.consentAt)}</Line>
          <Line label="Came from">{test ? 'Try it yourself (a test)' : view.source ? `The link with “${view.source}”` : 'The plain link'}</Line>
          <Line label="Time on it">{minutes(view.seconds)}</Line>
          <Line label="Handed in">{view.submittedAt ? when(view.submittedAt) : 'Not handed in'}</Line>
        </dl>
      </Panel>
    </Page>
  )
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="font-mono text-[9.5px] tracking-[0.1em] text-ink-3 uppercase">{label}</dt><dd className="mt-0.5 leading-relaxed text-ink">{children}</dd></div>
}
