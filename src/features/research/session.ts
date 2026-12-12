/**
 * One person going through the research once: what is kept on their device, and what is sent.
 *
 * The device holds the session until it is on the server, so nothing is lost with a poor connection or before the
 * database knows the tables (0020): it is sent again the next time the link is opened. The server is written only
 * through three functions (`research_save`, `research_contact`, `research_withdraw`), which store nothing without
 * consent and change a response only for the device that holds its key.
 *
 * Apart from training: this file does not import the app's store, and its keys are its own.
 */
import { supabase } from '@/data/supabase'
import { CONSENT_VERSION, STUDY, pathOf, rankingOf, type Answer } from './study'

export interface Blend { place: string; aura: string }
export interface Session {
  /** The research session: one time through. */
  id: string
  /** Known only to this device: what lets it bring its own response up to date. */
  key: string
  /** The same for every session from this device. Not an account, and no name. */
  participant: string
  study: string
  /** Where the link came from, when it said (`?g=`); `test` for the owner's own runs. */
  source?: string
  consent: boolean
  consentAt?: string
  /** How far they came: the furthest step reached, counted along their own path. */
  step: number
  answers: Record<string, Answer>
  picked: string[]
  /** Worlds in the order they were tapped while ranking. */
  tapped: string[]
  rejected: string[]
  blend: Blend | null
  status: 'started' | 'completed'
  /** Seconds spent answering, pauses left out. */
  seconds: number
  startedAt: string
  /** Whether the server has this session as it stands. */
  sent: boolean
  /** Asked to be invited. */
  invited?: boolean
  /** A name and an address waiting to be sent. Dropped from the device as soon as the server has them. */
  pending?: Contact
}
export interface Contact { name?: string; email?: string; account?: boolean }

/** What the server is given: the structure Prompt 05's backend reads. */
export interface ResponseRow {
  id: string; key: string; participant: string; study: string; source: string | null
  consent: boolean; consentVersion: string
  status: 'started' | 'completed'; step: number; steps: number
  answers: Record<string, Answer>
  picked: string[]; ranking: string[]; rejected: string[]; blend: Blend | null
  seconds: number
}

const KEY = `aura:research:${STUDY}`
const WHO = 'aura:research:participant'

const uuid = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const store = {
  get: (k: string): string | null => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode: the session lives for this visit */ } },
  drop: (k: string) => { try { localStorage.removeItem(k) } catch { /* nothing to drop */ } },
}

function participant(): string {
  const had = store.get(WHO)
  if (had) return had
  const made = uuid()
  store.set(WHO, made)
  return made
}

export function begin(source?: string): Session {
  return { id: uuid(), key: uuid(), participant: participant(), study: STUDY, source, consent: false, step: 0, answers: {}, picked: [], tapped: [], rejected: [], blend: null, status: 'started', seconds: 0, startedAt: new Date().toISOString(), sent: false }
}

/** The session this device was in, if it is of this study. */
export function resume(): Session | null {
  try {
    const s = JSON.parse(store.get(KEY) ?? 'null') as Session | null
    return s && s.study === STUDY && s.id && s.key ? s : null
  } catch {
    return null
  }
}

export const keep = (s: Session) => store.set(KEY, JSON.stringify(s))
export const forget = () => store.drop(KEY)

/** Trimmed, and nothing empty: an answer that says nothing is left out. */
function tidy(answers: Record<string, Answer>): Record<string, Answer> {
  const out: Record<string, Answer> = {}
  for (const [id, a] of Object.entries(answers)) {
    const text = a.text?.trim().slice(0, 800)
    const next: Answer = { ...(text ? { text } : {}), ...(a.choice ? { choice: a.choice } : {}), ...(a.choices?.length ? { choices: a.choices } : {}) }
    if (Object.keys(next).length) out[id] = next
  }
  return out
}

export function rowOf(s: Session): ResponseRow {
  return {
    id: s.id, key: s.key, participant: s.participant, study: s.study, source: s.source ?? null,
    consent: s.consent, consentVersion: CONSENT_VERSION,
    status: s.status, step: s.step, steps: pathOf(s.picked).length,
    answers: tidy(s.answers),
    picked: s.picked, ranking: s.picked.length ? rankingOf(s.tapped, s.picked) : [], rejected: s.rejected, blend: s.blend,
    seconds: Math.round(s.seconds),
  }
}

/** `sent`: the server has it. `kept`: it could not be sent and stays on the device. `off`: this build has no server. */
export type Sent = 'sent' | 'kept' | 'off'

async function call(fn: string, p: unknown): Promise<Sent> {
  if (!supabase) return 'off'
  try {
    const { error } = await supabase.rpc(fn, { p })
    return error ? 'kept' : 'sent'
  } catch {
    return 'kept'
  }
}

/** Nothing is sent before consent: the server would refuse it, and it is not asked. */
export const send = (s: Session): Promise<Sent> => (s.consent ? call('research_save', rowOf(s)) : Promise.resolve('kept'))

const sendContact = (s: Session, c: Contact): Promise<Sent> =>
  call('research_contact', { id: s.id, key: s.key, invite: true, name: c.name?.trim() || null, email: c.email?.trim() || null, account: !!c.account })

/**
 * Bring the server up to date with the session, and with a contact that is waiting. Returns the session as it now
 * stands (kept on the device too) and whether the server has it.
 */
export async function flush(s: Session): Promise<{ session: Session; sent: Sent }> {
  let sent = await send(s)
  let next: Session = { ...s, sent: sent === 'sent' }
  if (sent === 'sent' && s.pending) {
    const contact = await sendContact(s, s.pending)
    if (contact === 'sent') next = { ...next, pending: undefined }
    else { sent = contact; next = { ...next, sent: false } }
  }
  keep(next)
  return { session: next, sent }
}

export const withdraw = (s: Session): Promise<Sent> => call('research_withdraw', { id: s.id, key: s.key })
