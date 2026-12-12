/**
 * Research responses as the hub holds them while it is open: read from the server by an admin (0020), never kept on
 * the device and never put in the app's store. In the sample world there is no server to ask: the hub shows made-up
 * responses, marked as a sample everywhere (`sample`).
 */
import { useEffect } from 'react'
import { create } from 'zustand'
import { supabase } from '@/data/supabase'
import { useStore } from '@/data/store'
import { STUDY } from '@/features/research/study'
import type { StoredContact, StoredResponse } from '@/features/research/stored'

const COLUMNS = 'id, participant_id, study, status, consent, consent_version, consent_at, step, steps, answers, picked, ranking, rejected, blend, source, seconds, started_at, updated_at, submitted_at'

export type ResearchStatus = 'idle' | 'loading' | 'ok' | 'off' | 'missing' | 'denied' | 'offline'

interface ResearchState {
  status: ResearchStatus
  /** Every response of the study, the owner's own test runs included (`source === 'test'`). */
  responses: StoredResponse[]
  contacts: StoredContact[]
  /** Made-up responses, shown in the sample world only. */
  sample: boolean
  loadedAt: string | null
  load: (sample?: boolean) => Promise<void>
}

/** Responses that count: not the owner's test runs. */
export const counted = (rows: StoredResponse[]) => rows.filter((r) => r.source !== 'test')

export const useResearchData = create<ResearchState>((set) => ({
  status: 'idle', responses: [], contacts: [], sample: false, loadedAt: null,
  load: async (sample = false) => {
    if (sample) {
      const { sampleResearch } = await import('../model/researchSample')
      // Two of the made-up people "say which account is theirs": sample athletes, never the owner.
      const app = useStore.getState()
      return set({ status: 'ok', sample: true, loadedAt: new Date().toISOString(), ...sampleResearch(Object.keys(app.athletes).filter((id) => id !== app.meId)) })
    }
    if (!supabase) return set({ status: 'off', responses: [], contacts: [], sample: false })
    set({ status: 'loading' })
    const [r, c] = await Promise.all([
      supabase.from('research_responses').select(COLUMNS).eq('study', STUDY).order('started_at', { ascending: false }),
      supabase.from('research_contacts').select('participant_id, study, name, email, athlete_id, invite, created_at').eq('study', STUDY),
    ])
    if (r.error) {
      const missing = r.error.code === '42P01' || r.error.code === 'PGRST205' || /does not exist|schema cache/i.test(r.error.message)
      return set({ status: missing ? 'missing' : r.error.code === '42501' ? 'denied' : 'offline', responses: [], contacts: [], sample: false })
    }
    set({ status: 'ok', sample: false, loadedAt: new Date().toISOString(), responses: (r.data ?? []) as StoredResponse[], contacts: c.error ? [] : ((c.data ?? []) as StoredContact[]) })
  },
}))

export const PROBLEMS: Record<Exclude<ResearchStatus, 'idle' | 'loading' | 'ok'>, string> = {
  off: 'This build has no server, so responses cannot be read here.',
  missing: 'The research tables are not on the server yet (migration 0020).',
  denied: 'Only an admin account can read responses. Sign in with yours.',
  offline: 'The server could not be reached. Try again.',
}

/**
 * The responses, fetched when a page that needs them opens: the made-up ones in the sample world, the server's
 * otherwise. Going from one world to the other fetches again, so the two are never on screen together.
 */
export function useResearch() {
  const demo = useStore((s) => s.demo)
  const state = useResearchData()
  const { status, sample, load } = state
  useEffect(() => { if (status === 'idle' || (status !== 'loading' && sample !== demo)) void load(demo) }, [status, sample, demo, load])
  return { ...state, demo, reload: () => load(demo) }
}

/**
 * Remove the owner's own test runs (`source = 'test'`): an admin may delete responses (0020). In the sample world
 * nothing is on a server, so they are only taken off the screen. Gives the server's words when it refused.
 */
export async function removeTests(): Promise<string | null> {
  const s = useResearchData.getState()
  if (s.sample) { useResearchData.setState({ responses: s.responses.filter((r) => r.source !== 'test') }); return null }
  if (!supabase) return PROBLEMS.off
  const { error } = await supabase.from('research_responses').delete().eq('study', STUDY).eq('source', 'test')
  if (error) return error.message
  await s.load(false)
  return null
}
