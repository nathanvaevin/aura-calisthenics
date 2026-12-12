/**
 * Keeps a signed-in admin's hub records in step with the server (0021), on a channel of its own: not the sync engine
 * (that is athletes' data) and not the app's store. If the tables are not on the server yet, or it cannot be
 * reached, the hub carries on with what the device has and says so. Never throws.
 */
import { create } from 'zustand'
import { supabase } from '@/data/supabase'
import { useStore } from '@/data/store'
import { useHub } from './hubStore'
import type { HubEvent, HubItem, HubLink, Kind } from '../model/items'

type Row = Record<string, unknown>
interface Failure { message: string; code?: string }
const missing = (e: Failure) => e.code === '42P01' || e.code === 'PGRST205' || e.code === 'PGRST202' || /does not exist|schema cache/i.test(e.message)

/** What an admin is told about the whole platform: counts only (`hub_platform()` in 0021). */
export interface Platform {
  generated_at: string; accounts: number; new_7d: number; new_28d: number; trained_7d: number; trained_28d: number; trained_ever: number
  sessions_28d: number; enrolled: number; courses_active: number; coaches: number; by_week: { week: string; accounts: number }[]
}

interface CloudState {
  /** local: no account on this device, records stay here · unavailable: the tables are not on the server (0021 not run) */
  status: 'idle' | 'local' | 'ok' | 'offline' | 'unavailable' | 'denied'
  error: string | null
  syncedAt: string | null
  platform: Platform | null
  /** Why there are no platform counts. */
  platformStatus: 'idle' | 'ok' | 'unavailable' | 'local' | 'offline'
}
export const useHubCloud = create<CloudState>(() => ({ status: 'idle', error: null, syncedAt: null, platform: null, platformStatus: 'idle' }))

const text = (v: unknown) => (typeof v === 'string' ? v : '')
const orNull = (v: unknown) => (typeof v === 'string' && v ? v : null)

export const itemToRow = (i: HubItem, owner: string): Row => ({ id: i.id, owner_id: owner, kind: i.kind, title: i.title.slice(0, 300), body: i.body.slice(0, 20000), status: i.status, priority: i.priority, parent_id: i.parentId, due: i.due, data: i.data, created_at: i.createdAt, updated_at: i.updatedAt, deleted_at: i.deletedAt })
export const itemFromRow = (r: Row): HubItem => ({ id: String(r.id), kind: text(r.kind) as Kind, title: text(r.title), body: text(r.body), status: text(r.status), priority: Number(r.priority) || 0, parentId: orNull(r.parent_id), due: orNull(r.due), data: r.data && typeof r.data === 'object' ? (r.data as Record<string, unknown>) : {}, createdAt: new Date(text(r.created_at)).toISOString(), updatedAt: new Date(text(r.updated_at)).toISOString(), deletedAt: r.deleted_at ? new Date(text(r.deleted_at)).toISOString() : null })
const linkToRow = (l: HubLink, owner: string): Row => ({ id: l.id, owner_id: owner, from_id: l.fromId, to_id: l.toId, rel: l.rel, created_at: l.createdAt })
const linkFromRow = (r: Row): HubLink => ({ id: String(r.id), fromId: String(r.from_id), toId: String(r.to_id), rel: (text(r.rel) || 'from') as HubLink['rel'], createdAt: text(r.created_at) })
const eventToRow = (e: HubEvent, owner: string): Row => ({ id: e.id, owner_id: owner, item_id: e.itemId, at: e.at, type: e.type, text: e.text.slice(0, 4000) })
const eventFromRow = (r: Row): HubEvent => ({ id: String(r.id), itemId: String(r.item_id), at: new Date(text(r.at)).toISOString(), type: text(r.type) as HubEvent['type'], text: text(r.text) })

/** The account whose hub this is, when it is a real admin's: signed in, not the sample world. */
function account(): string | null {
  const s = useStore.getState()
  return supabase && s.cloudUid && !s.demo && s.athletes[s.cloudUid]?.roles.includes('admin') && useHub.getState().scope === s.cloudUid ? s.cloudUid : null
}

const PAGE = 1000
async function every(table: string, order: string): Promise<Row[]> {
  const out: Row[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase!.from(table).select('*').order(order).order('id').range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...((data as Row[] | null) ?? []))
    if (!data || data.length < PAGE) return out
  }
}

let working: Promise<void> = Promise.resolve()

/** Fetch, merge, then send what the server has not got. One at a time. */
export function syncHub(): Promise<void> {
  working = working.then(run)
  return working
}

async function run(): Promise<void> {
  const owner = account()
  if (!owner) { useHubCloud.setState({ status: 'local' }); return }
  try {
    const [items, links, events] = await Promise.all([every('hub_items', 'created_at'), every('hub_links', 'created_at'), every('hub_events', 'at')])
    if (account() !== owner) return
    useHub.getState().merge({ items: items.map(itemFromRow), links: links.map(linkFromRow), events: events.map(eventFromRow) })

    const s = useHub.getState(), dirty = s.dirty.slice(), has = new Set(dirty)
    if (dirty.length) {
      const must = async (q: PromiseLike<{ error: Failure | null }>) => { const { error } = await q; if (error) throw error }
      const sendItems = s.items.filter((i) => has.has(`item:${i.id}`))
      // A parent that is not on the server and not in this batch cannot be pointed at.
      const known = new Set([...items.map((r) => String(r.id)), ...sendItems.map((i) => i.id)])
      if (sendItems.length) await must(supabase!.from('hub_items').upsert(sendItems.map((i) => itemToRow({ ...i, parentId: i.parentId && known.has(i.parentId) ? i.parentId : null }, owner)), { onConflict: 'id' }))
      const sendLinks = s.links.filter((l) => has.has(`link:${l.id}`) && known.has(l.fromId) && known.has(l.toId))
      if (sendLinks.length) await must(supabase!.from('hub_links').upsert(sendLinks.map((l) => linkToRow(l, owner)), { onConflict: 'id', ignoreDuplicates: true }))
      const gone = dirty.filter((k) => k.startsWith('gone:link:')).map((k) => k.slice(10))
      if (gone.length) await must(supabase!.from('hub_links').delete().in('id', gone))
      const sendEvents = s.events.filter((e) => has.has(`event:${e.id}`) && known.has(e.itemId))
      if (sendEvents.length) await must(supabase!.from('hub_events').upsert(sendEvents.map((e) => eventToRow(e, owner)), { onConflict: 'id', ignoreDuplicates: true }))
      // Only what is still as it was sent counts as sent.
      const now = useHub.getState()
      useHub.getState().sent(dirty.filter((k) => !k.startsWith('item:') || now.items.find((i) => `item:${i.id}` === k) === s.items.find((i) => `item:${i.id}` === k)))
    }
    useHubCloud.setState({ status: 'ok', error: null, syncedAt: new Date().toISOString() })
  } catch (e) {
    const f = e as Failure
    useHubCloud.setState({ status: missing(f) ? 'unavailable' : f.code === '42501' ? 'denied' : 'offline', error: f.message || 'Could not be saved.' })
  }
}

/** The counts of the whole platform. Asked for when a page wants them. Never throws. */
export async function loadPlatform(): Promise<void> {
  const s = useStore.getState()
  if (!supabase || !s.cloudUid || s.demo) { useHubCloud.setState({ platform: null, platformStatus: 'local' }); return }
  const { data, error } = await supabase.rpc('hub_platform')
  if (error) { useHubCloud.setState({ platform: null, platformStatus: missing(error) ? 'unavailable' : 'offline' }); return }
  useHubCloud.setState({ platform: data as Platform, platformStatus: 'ok' })
}

let started = false

/** Called when the hub opens: fetch now, send changes as they are made, fetch again when the device comes back. */
export function startHubCloud() {
  if (started) { void syncHub(); return }
  started = true
  let debounce: ReturnType<typeof setTimeout> | null = null
  let last = useHub.getState()
  useHub.subscribe((s) => {
    const before = last
    last = s
    if (s.scope !== before.scope) return void syncHub()
    if (s.dirty.length && s.dirty.some((k) => !before.dirty.includes(k))) { if (debounce) clearTimeout(debounce); debounce = setTimeout(() => void syncHub(), 900) }
  })
  window.addEventListener('online', () => void syncHub())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.location.pathname.includes('/hub')) void syncHub() })
  void syncHub()
}
