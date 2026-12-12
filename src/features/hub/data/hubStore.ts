/**
 * The hub's own records on this device: campaigns, projects, tasks, experiments, decisions, insights, their links
 * and their history. Kept apart from the app's store (`src/data/store.ts`), which is athletes' data: nothing here is
 * read by a training screen, by the sync engine or by the scoring, and nothing here writes an athlete's record.
 *
 * Kept per account (`scope`), and the sample world has a scope of its own, so sample records never sit beside real
 * ones. `hubCloud.ts` keeps a signed-in admin's records in step with the server (0021).
 */
import { create } from 'zustand'
import { KINDS, statusOf, type HubEvent, type HubItem, type HubLink, type Kind } from '../model/items'

const KEY = 'aura:hub:v1:'
const uid = () => crypto.randomUUID()
const nowIso = () => new Date().toISOString()

interface Kept { items: HubItem[]; links: HubLink[]; events: HubEvent[]; dirty: string[] }
const EMPTY: Kept = { items: [], links: [], events: [], dirty: [] }

interface HubState extends Kept {
  /** Whose records these are: an account id, `local` (no account), or `sample`. `null` until opened. */
  scope: string | null
  open: (scope: string) => void
  create: (kind: Kind, patch?: Partial<Omit<HubItem, 'id' | 'kind'>>, why?: string) => string
  update: (id: string, patch: Partial<Omit<HubItem, 'id' | 'kind' | 'createdAt'>>, why?: string) => void
  /** Change part of an item's `data` and leave the rest. */
  setData: (id: string, patch: Record<string, unknown>, why?: string) => void
  remove: (id: string) => void
  link: (fromId: string, toId: string, rel?: HubLink['rel']) => void
  unlink: (id: string) => void
  /** A line in an item's history: a note of the owner's, or something that happened. */
  note: (itemId: string, text: string, type?: HubEvent['type']) => void
  /** The cloud's side: what the server holds, merged in; what it has received. */
  merge: (server: { items: HubItem[]; links: HubLink[]; events: HubEvent[] }) => void
  sent: (keys: string[]) => void
}

const read = (scope: string): Kept => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY + scope) ?? 'null') as Partial<Kept> | null
    if (v && Array.isArray(v.items)) return { items: v.items, links: v.links ?? [], events: v.events ?? [], dirty: v.dirty ?? [] }
  } catch { /* An unreadable copy is treated as none. */ }
  return EMPTY
}

export const useHub = create<HubState>((set, get) => {
  const mark = (...keys: string[]) => [...new Set([...get().dirty, ...keys])]
  const event = (itemId: string, type: HubEvent['type'], text: string): HubEvent => ({ id: uid(), itemId, at: nowIso(), type, text })

  return {
    ...EMPTY,
    scope: null,
    open: (scope) => { if (get().scope !== scope) set({ scope, ...read(scope) }) },

    create: (kind, patch = {}, why) => {
      const id = uid(), at = nowIso()
      const item: HubItem = { id, kind, title: '', body: '', status: KINDS[kind].statuses[0].id, priority: 0, parentId: null, due: null, data: {}, createdAt: at, updatedAt: at, deletedAt: null, ...patch }
      const e = event(id, 'created', why ?? `${KINDS[kind].name} made`)
      set({ items: [...get().items, item], events: [...get().events, e], dirty: mark(`item:${id}`, `event:${e.id}`) })
      return id
    },

    update: (id, patch, why) => {
      const was = get().items.find((i) => i.id === id)
      if (!was) return
      const next: HubItem = { ...was, ...patch, updatedAt: nowIso() }
      const events: HubEvent[] = []
      if (patch.status && patch.status !== was.status) events.push(event(id, 'status', `${statusOf(was).label} → ${statusOf(next).label}${why ? `: ${why}` : ''}`))
      else if (why) events.push(event(id, 'edited', why))
      set({ items: get().items.map((i) => (i.id === id ? next : i)), events: [...get().events, ...events], dirty: mark(`item:${id}`, ...events.map((e) => `event:${e.id}`)) })
    },

    setData: (id, patch, why) => { const was = get().items.find((i) => i.id === id); if (was) get().update(id, { data: { ...was.data, ...patch } }, why) },

    remove: (id) => {
      const at = nowIso()
      // What belonged to it goes with it.
      const gone = new Set([id, ...get().items.filter((i) => i.parentId === id).map((i) => i.id)])
      set({ items: get().items.map((i) => (gone.has(i.id) ? { ...i, deletedAt: at, updatedAt: at } : i)), dirty: mark(...[...gone].map((g) => `item:${g}`)) })
    },

    link: (fromId, toId, rel = 'from') => {
      if (fromId === toId || get().links.some((l) => (l.fromId === fromId && l.toId === toId) || (l.fromId === toId && l.toId === fromId))) return
      const l: HubLink = { id: uid(), fromId, toId, rel, createdAt: nowIso() }
      const title = (id: string) => get().items.find((i) => i.id === id)?.title || 'an item'
      const es = [event(fromId, 'linked', `Linked to “${title(toId)}”`), event(toId, 'linked', `Linked to “${title(fromId)}”`)]
      set({ links: [...get().links, l], events: [...get().events, ...es], dirty: mark(`link:${l.id}`, ...es.map((e) => `event:${e.id}`)) })
    },

    unlink: (id) => set({ links: get().links.filter((l) => l.id !== id), dirty: mark(`gone:link:${id}`).filter((k) => k !== `link:${id}`) }),

    note: (itemId, text, type = 'note') => { const t = text.trim(); if (!t) return; const e = event(itemId, type, t); set({ events: [...get().events, e], dirty: mark(`event:${e.id}`) }) },

    merge: (server) => {
      const s = get(), dirty = new Set(s.dirty)
      // An item: the newer of the two; one changed here and not yet sent is kept.
      const items = new Map(s.items.map((i) => [i.id, i]))
      for (const r of server.items) { const mine = items.get(r.id); if (!mine || (!dirty.has(`item:${r.id}`) && r.updatedAt >= mine.updatedAt) || r.updatedAt > mine.updatedAt) items.set(r.id, r) }
      // A link: what the server holds, and what is still to be sent from here; one removed here stays removed.
      const there = new Set(server.links.map((l) => l.id))
      const links = [...server.links.filter((l) => !dirty.has(`gone:link:${l.id}`)), ...s.links.filter((l) => !there.has(l.id) && dirty.has(`link:${l.id}`))]
      // History only grows.
      const seen = new Set(s.events.map((e) => e.id))
      const events = [...s.events, ...server.events.filter((e) => !seen.has(e.id))].sort((a, b) => a.at.localeCompare(b.at))
      set({ items: [...items.values()], links, events })
    },

    sent: (keys) => { const done = new Set(keys); set({ dirty: get().dirty.filter((k) => !done.has(k)) }) },
  }
})

// Everything is written to the device as it changes.
useHub.subscribe((s) => {
  if (!s.scope) return
  try { localStorage.setItem(KEY + s.scope, JSON.stringify({ items: s.items, links: s.links, events: s.events, dirty: s.dirty } satisfies Kept)) } catch { /* A full device keeps what it has in memory. */ }
})

/** An item's history, oldest first. */
export const historyOf = (events: HubEvent[], itemId: string) => events.filter((e) => e.itemId === itemId).sort((a, b) => a.at.localeCompare(b.at))
