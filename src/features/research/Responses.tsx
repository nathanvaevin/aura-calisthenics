import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ArrowLeft, Check, Copy, Download, ExternalLink, RefreshCw } from 'lucide-react'
import { supabase } from '@/data/supabase'
import { useIsAdmin } from '@/data/hooks'
import { Eyebrow, Fold, Sheet, useWide } from '@/ui/primitives'
import { QrCode } from '@/ui/QrCode'
import { cx } from '@/lib/format'
import { FEELINGS, STEPS, STUDY, WORLDS, worldById, type Answer, type Step } from './study'

/** A response as the server holds it (0020). The key that lets a device change its own response is never asked for. */
export interface StoredResponse {
  id: string; participant_id: string; study: string; status: 'started' | 'completed'
  consent: boolean; consent_version: string; consent_at: string
  step: number; steps: number
  answers: Record<string, Answer>
  picked: string[]; ranking: string[]; rejected: string[]; blend: { place: string; aura: string } | null
  source: string | null; seconds: number | null
  started_at: string; updated_at: string; submitted_at: string | null
}
export interface StoredContact { participant_id: string; study: string; name: string | null; email: string | null; athlete_id: string | null; invite: boolean; created_at: string }

const COLUMNS = 'id, participant_id, study, status, consent, consent_version, consent_at, step, steps, answers, picked, ranking, rejected, blend, source, seconds, started_at, updated_at, submitted_at'
const nameOf = (id: string) => worldById[id]?.name ?? id
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** An answer in words: the labels someone tapped, and what they wrote. */
export function inWords(step: Step, a: Answer | undefined): string {
  if (!a) return ''
  const label = (id: string) => ('options' in step ? step.options.find((o) => o.id === id)?.label : undefined) ?? id
  return [a.choice && label(a.choice), a.choices?.map(label).join(', '), a.text].filter(Boolean).join(' · ')
}

/**
 * The Why Behind Movement, the owner's side (his fourth brief, 2026-12-12): the link to send, whether people finish,
 * and each response as it was given. Enough to run the research; the management backend proper is the next brief.
 * The owner's own test runs (`…/why?test`) are kept and shown apart: they are not counted.
 */
export default function Responses() {
  const admin = useIsAdmin()
  const navigate = useNavigate()
  const wide = useWide()
  const link = `${window.location.origin}${import.meta.env.BASE_URL}why`
  const [rows, setRows] = useState<StoredResponse[] | null>(null)
  const [contacts, setContacts] = useState<StoredContact[]>([])
  const [problem, setProblem] = useState<'off' | 'missing' | 'denied' | 'offline' | null>(null)
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState<StoredResponse | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return setProblem('off')
    const [r, c] = await Promise.all([
      supabase.from('research_responses').select(COLUMNS).eq('study', STUDY).order('started_at', { ascending: false }),
      supabase.from('research_contacts').select('participant_id, study, name, email, athlete_id, invite, created_at').eq('study', STUDY),
    ])
    if (r.error) {
      const missing = r.error.code === '42P01' || r.error.code === 'PGRST205' || /does not exist|schema cache/i.test(r.error.message)
      return setProblem(missing ? 'missing' : r.error.code === '42501' ? 'denied' : 'offline')
    }
    setProblem(null)
    setRows((r.data ?? []) as unknown as StoredResponse[])
    setContacts((c.data ?? []) as StoredContact[])
  }, [])
  useEffect(() => { if (admin) void load() }, [admin, load])

  const real = useMemo(() => (rows ?? []).filter((r) => r.source !== 'test'), [rows])
  const tests = (rows ?? []).length - real.length
  const done = real.filter((r) => r.status === 'completed')
  const contactOf = (r: StoredResponse) => contacts.find((c) => c.participant_id === r.participant_id)

  if (!admin) return <Navigate to="/" replace />

  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2200) } catch { /* the address is on the page to copy by hand */ } }
  const download = () => {
    const body = JSON.stringify({ study: STUDY, exported: new Date().toISOString(), questions: STEPS.map((s) => ({ id: s.id, kind: s.kind, ask: s.ask, options: 'options' in s ? s.options : undefined })), worlds: WORLDS.map((w) => ({ id: w.id, name: w.name })), responses: rows ?? [], contacts }, null, 2)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
    a.download = `why-behind-movement-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[760px] px-5 pt-5 pb-24" data-research-admin>
      <button aria-label="Back" onClick={() => navigate(-1)} className="pressable flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-2"><ArrowLeft size={17} /></button>
      <Eyebrow className="mt-6">Research · only you see this</Eyebrow>
      <h1 className="display mt-2 text-[38px] leading-[1.05]">The Why Behind Movement</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">Send the link. Anyone can answer, with or without an account, in about six minutes.</p>

      <div className="card mt-6 p-4">
        <div className="truncate font-mono text-[13px] text-ink" data-link>{link}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={copy} className="btn btn-primary btn-sm" data-copy>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy the link'}</button>
          <a href={`${import.meta.env.BASE_URL}why?test`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" data-try><ExternalLink size={14} /> Try it yourself</a>
        </div>
        <p className="mt-3 text-[12.5px] leading-snug text-ink-3">Your own tries are marked as tests and are not counted. Put <span className="font-mono">?g=</span> and a word after the link to see where answers came from: <span className="font-mono">…/why?g=alumni</span>.</p>
      </div>

      {problem && (
        <p className="mt-5 rounded-card border border-line bg-surface p-4 text-[14px] leading-relaxed text-ink-2" data-problem={problem} role="status">
          {problem === 'off' && 'This build has no server, so there are no responses to read here.'}
          {problem === 'missing' && 'The database does not know research answers yet. Run 0020_research.sql in the Supabase SQL editor; until then answers stay on each person’s device and are sent when they open the link again.'}
          {problem === 'denied' && 'Sign in as the owner to read responses.'}
          {problem === 'offline' && 'Could not reach the server just now.'}
        </p>
      )}

      {rows && (
        <>
          <div className="mt-5 grid grid-cols-3 gap-2.5" data-counts>
            {([['Started', real.length], ['Finished', done.length], ['Ask me first', real.filter((r) => contactOf(r)?.invite).length]] as const).map(([label, n]) => (
              <div key={label} className="card p-4"><div className="num text-[30px] leading-none">{n}</div><div className="mt-1.5 text-[12.5px] text-ink-3">{label}</div></div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-[12.5px] text-ink-3">
            <span>{tests ? `${tests} test ${tests === 1 ? 'run' : 'runs'} of yours left out.` : ''}</span>
            <span className="flex gap-4">
              <button onClick={() => void load()} className="flex items-center gap-1 underline"><RefreshCw size={12} /> Refresh</button>
              <button onClick={download} className="flex items-center gap-1 underline" data-download><Download size={12} /> Download all</button>
            </span>
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            <Fold id="responses" title="Responses" open={wide} summary={rows.length ? `${rows.length} in all, newest first` : 'None yet'}>
              <div className="flex flex-col gap-2" data-response-list>
                {rows.map((r) => {
                  const c = contactOf(r)
                  return (
                    <button key={r.id} onClick={() => setOpen(r)} data-response={r.id} className="card pressable flex items-center gap-3 p-3.5 text-left">
                      <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', r.status === 'completed' ? 'bg-accent' : 'border border-line-strong')} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{c?.name || 'No name'}{r.source === 'test' ? ' · test' : r.source ? ` · ${r.source}` : ''}</span>
                        <span className="block truncate text-[12.5px] text-ink-3">{when(r.started_at)} · {r.status === 'completed' ? `finished in ${Math.max(1, Math.round((r.seconds ?? 0) / 60))} min` : `stopped at ${r.step} of ${r.steps}`}{r.ranking[0] ? ` · ${nameOf(r.ranking[0])}` : ''}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </Fold>
            <Fold id="link-qr" title="A code to scan" summary="For a poster in the gym, or a screen">
              <div className="flex justify-center rounded-card bg-white p-5"><QrCode value={link} size={220} /></div>
            </Fold>
          </div>
        </>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} eyebrow={open ? `${when(open.started_at)} · ${open.status === 'completed' ? 'finished' : `stopped at ${open.step} of ${open.steps}`}` : ''} title={open ? contactOf(open)?.name || 'No name' : ''}>
        {open && (
          <div className="flex flex-col gap-4 text-[14px]" data-response-detail>
            {contactOf(open)?.email && <Line label="Asked to be invited">{contactOf(open)!.email}{contactOf(open)!.athlete_id ? ' · says which account is theirs' : ''}</Line>}
            {STEPS.filter((s) => s.kind === 'text' || s.kind === 'one' || s.kind === 'many').map((s) => inWords(s, open.answers[s.id]) && <Line key={s.id} label={s.ask}>{inWords(s, open.answers[s.id])}</Line>)}
            {open.answers.guide?.choice && <Line label="Shown round by">{open.answers.guide.choice === 'male' ? 'The male character' : 'The female character'}{open.answers.seen?.choice === 'stills' ? ' · saw stills, not the live worlds' : ''}</Line>}
            <Line label="Worlds chosen">{open.picked.map(nameOf).join(', ') || 'None'}{open.answers.order?.choices?.length ? ` · shown first: ${open.answers.order.choices.slice(0, 3).map(nameOf).join(', ')}` : ''}</Line>
            {open.picked.map((id) => {
              const a = open.answers[`feel.${id}`]
              return a && <Line key={id} label={`Inside ${nameOf(id)}`}>{[FEELINGS.find((f) => f.id === a.choice)?.label, a.text].filter(Boolean).join(' · ')}</Line>
            })}
            {open.ranking.length > 0 && <Line label="In order">{open.ranking.map((id, i) => `${i + 1}. ${nameOf(id)}`).join('  ')}</Line>}
            {open.blend && <Line label="Their own">The place of {nameOf(open.blend.place)}, the light of {nameOf(open.blend.aura)}</Line>}
            <Line label="Would not want">{open.rejected.map(nameOf).join(', ') || 'None'}{open.answers.reject?.text ? ` · ${open.answers.reject.text}` : ''}</Line>
            <Line label="Agreed to">{open.consent_version} · {when(open.consent_at)}</Line>
          </div>
        )}
      </Sheet>
    </div>
  )
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-mono text-[10px] tracking-[0.1em] text-ink-3 uppercase">{label}</div>
      <div className="mt-1 leading-relaxed text-ink">{children}</div>
    </div>
  )
}
