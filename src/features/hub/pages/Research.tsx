/** The research projects of the hub (the owner's fifth brief, §5). One today: The Why Behind Movement. */
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { STUDY } from '@/features/research/study'
import { PROBLEMS, counted, useResearch } from '../data/researchData'
import { minutes, summary } from '../model/research'
import { BasisTag, Note, Page, Pill } from '../ui'
import { STUDIES, when } from './ResearchProject'

export default function Research() {
  const navigate = useNavigate()
  const data = useResearch()
  const sum = useMemo(() => summary(counted(data.responses), data.contacts), [data.responses, data.contacts])
  const problem = data.status === 'off' || data.status === 'missing' || data.status === 'denied' || data.status === 'offline' ? data.status : null
  const figure = (label: string, value: string, id: string) => <span className="min-w-0"><span className="block text-[22px] leading-none font-medium tracking-tight" data-figure={id}>{value}</span><span className="mt-1 block text-[11.5px] text-ink-3">{label}</span></span>
  return (
    <Page eyebrow="Understand" title="Research" lead="A research project asks people something and keeps what they answer, apart from their training. Open one to see who took part and what they said.">
      {problem && <div data-problem={problem} role="status"><Note tone="warn">{PROBLEMS[problem]}</Note></div>}
      <button type="button" onClick={() => navigate(`/hub/research/${STUDY}`)} data-study={STUDY} className="card pressable block w-full p-4 text-left lg:p-5">
        <span className="flex items-start justify-between gap-4">
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2"><span className="text-[17px] font-medium">{STUDIES[STUDY].name}</span><BasisTag basis="research" /><Pill tone="good">Open: the link works</Pill>{data.sample && <span data-sample-responses><Pill tone="warn">Made-up responses</Pill></span>}</span>
            <span className="mt-1 block max-w-[620px] text-[13px] text-ink-2">{STUDIES[STUDY].line}</span>
          </span>
          <ChevronRight size={18} className="mt-1 shrink-0 text-ink-3" />
        </span>
        <span className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {figure('Participants', problem ? '–' : String(sum.started), 'participants')}
          {figure(sum.started ? `Completion · ${sum.completed} of ${sum.started}` : 'Completion', sum.rate === null ? '–' : `${Math.round(sum.rate)}%`, 'completion')}
          {figure('Median time', minutes(sum.medianSeconds), 'time')}
          {figure('Last response', sum.last ? when(sum.last) : '–', 'last')}
        </span>
      </button>
      <Note>There is one research project today. A new one (other questions, another link) is made in the code for now: tell me what you want to ask, and it appears here beside this one.</Note>
    </Page>
  )
}
