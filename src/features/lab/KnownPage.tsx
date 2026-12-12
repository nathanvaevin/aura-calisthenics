import { Navigate, useNavigate } from 'react-router'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useIsAdmin } from '@/data/hooks'
import { Eyebrow, Fold, useWide } from '@/ui/primitives'
import { KNOWN, LIMITS, LOOKED_UP } from './known'

/**
 * What is known about why people train: the owner's alone (his request, 2026-12-12: to have this research at hand,
 * always). The findings the universes' reasons were read from, each with where it comes from, and how far to trust
 * them. A page to read, so it scrolls; each subject is one line until it is wanted.
 */
export default function Known() {
  const admin = useIsAdmin()
  const navigate = useNavigate()
  const wide = useWide()
  if (!admin) return <Navigate to="/" replace />
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[760px] px-5 pt-5 pb-24" data-known>
      <button aria-label="Back" onClick={() => navigate(-1)} className="pressable flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-2"><ArrowLeft size={17} /></button>
      <Eyebrow className="mt-6">Research · only you see this</Eyebrow>
      <h1 className="display mt-2 text-[38px] leading-[1.05]">Why people train</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">What published research says, looked up on {LOOKED_UP}. The reasons behind the universes were read from this. It is not your own research: that is under <button className="underline" onClick={() => navigate('/lab/research')}>The Why Behind Movement</button>.</p>
      <div className="mt-7 flex flex-col gap-2.5">
        {KNOWN.map((k) => (
          <Fold key={k.id} id={`known-${k.id}`} title={k.title} summary={k.short} open={wide && k.id === 'stay'}>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-[14px] leading-relaxed text-ink-2" data-known-section={k.id}>
              {k.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <div className="mt-4 flex flex-col gap-1.5">
              {k.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[12.5px] text-ink-3 underline decoration-line-strong underline-offset-2 hover:text-ink"><ExternalLink size={12} className="shrink-0" />{s.label}</a>
              ))}
            </div>
          </Fold>
        ))}
        <Fold id="known-limits" title="How far to trust it" summary="A reading of thin evidence: hypotheses for your own research to test.">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[14px] leading-relaxed text-ink-2" data-known-limits>
            {LIMITS.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </Fold>
      </div>
    </div>
  )
}
