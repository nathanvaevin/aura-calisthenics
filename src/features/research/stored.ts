/**
 * A research response as the server holds it (0020), and an answer said in words. Plain data: read by the owner's
 * Management & Intelligence Hub (`src/features/hub`), never by a participant's screen.
 */
import type { Answer, Step } from './study'

/** A response as the server holds it. The key that lets a device change its own response is never asked for. */
export interface StoredResponse {
  id: string; participant_id: string; study: string; status: 'started' | 'completed'
  consent: boolean; consent_version: string; consent_at: string
  step: number; steps: number
  answers: Record<string, Answer>
  picked: string[]; ranking: string[]; rejected: string[]; blend: { place: string; aura: string } | null
  source: string | null; seconds: number | null
  started_at: string; updated_at: string; submitted_at: string | null
}

/** Only for someone who asked to be invited: a name and an address, and their account if they said which it is. */
export interface StoredContact { participant_id: string; study: string; name: string | null; email: string | null; athlete_id: string | null; invite: boolean; created_at: string }

/** An answer in words: the labels someone tapped, and what they wrote. */
export function inWords(step: Step, a: Answer | undefined): string {
  if (!a) return ''
  const label = (id: string) => ('options' in step ? step.options.find((o) => o.id === id)?.label : undefined) ?? id
  return [a.choice && label(a.choice), a.choices?.map(label).join(', '), a.text].filter(Boolean).join(' · ')
}
