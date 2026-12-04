import { useEffect, useRef, useState } from 'react'
import type { DisciplineId } from '@/domain/types'
import type { SkillStatuses } from '@/domain/scoring/skills'
import { worldOf, type WorldState } from '@/domain/world'
import type { PerformerSpec } from '../player'
import { createActor, type Actor } from '../character'
import { styleOf } from '../styles'
import { skinOf } from '../world/skins'
import { PeakScene } from './scene'
import { cx } from '@/lib/format'

export interface PeakHandle {
  /** Goes to a terrace and comes in close. */
  lookAt: (skillId: string) => void
  /** Stands back to see the whole flank. */
  standBack: () => void
  /** Goes right in to a terrace, the character going ahead to it: the way into its exercise. Resolves on arrival. */
  arrive: (skillId: string) => Promise<void>
  /** Where a terrace is on the screen. */
  place: (skillId: string) => { x: number; y: number }
}

/**
 * Handstand World 2.0 on screen (a design exploration; see `scene.ts`). One finger goes round the mountain and up and
 * down it; two fingers, a wheel, or a double touch come nearer and stand back; a touch on a terrace chooses it
 * (`onChoose`), and a touch on the mountain where nothing stands lets it go.
 *
 * It fills its parent. This file brings in the 3D engine: load it lazily.
 */
export default function World2({ discipline, state, statuses, hero, glow, chosen, onChoose, handle }: {
  discipline: DisciplineId
  state: WorldState
  statuses: SkillStatuses
  hero?: PerformerSpec
  glow?: string
  chosen: string | null
  onChoose: (skillId: string | null) => void
  handle?: React.RefObject<PeakHandle | null>
}) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null)
  const scene = useRef<PeakScene | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const world = worldOf(discipline)
  const universe = hero?.style?.universe ?? 'aura'
  const latest = useRef({ state, statuses, onChoose, chosen })
  latest.current = { state, statuses, onChoose, chosen }

  useEffect(() => {
    const el = box.current, cv = canvas.current
    if (!el || !cv) return
    const css = getComputedStyle(el)
    const colourOf = (d: string) => css.getPropertyValue(`--d-${d}`).trim() || '#ffffff'
    let s: PeakScene
    try { s = new PeakScene(cv, world, skinOf(universe), colourOf(discipline), colourOf) } catch { setFailed(true); return }
    scene.current = s
    if (import.meta.env.DEV) (window as unknown as { __peak?: PeakScene }).__peak = s
    const size = () => s.resize(el.clientWidth, el.clientHeight)
    size()
    s.setState(latest.current.state, latest.current.statuses, true)
    // It opens on the whole flank, turned to where the athlete stands, and comes in to them.
    s.lookAt(latest.current.state.here, true, 0)
    const opening = window.setTimeout(() => s.lookAt(latest.current.state.here, false, 0.7), 1300)
    const watch = new ResizeObserver(size)
    watch.observe(el)
    let raf = 0, last = 0, active = true
    const at = { x: 0, y: 0, seen: 0, near: 0 }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!active) { last = 0; return }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      s.render(dt)
      const list = labels.current?.children
      if (list) for (let i = 0; i < list.length; i++) {
        const node = list[i] as HTMLElement
        s.place(node.dataset.spot!, at)
        // Names are read where a terrace is near enough to tell from its neighbours; a chain's name from further off.
        const sign = !!node.dataset.sign
        const shown = at.seen > 0.6 && node.dataset.state !== 'far' && (sign ? at.near > 24 : at.near > 40 || node.dataset.spot === latest.current.chosen)
        node.style.opacity = shown ? String(Math.min(1, at.seen)) : '0'
        if (shown) node.style.transform = `translate(${at.x.toFixed(1)}px, ${(at.y + at.near * (sign ? -1.25 : 0.2)).toFixed(1)}px) translate(-50%, 0)`
      }
    }
    raf = requestAnimationFrame(frame)
    const seen = new IntersectionObserver(([e]) => { active = e.isIntersecting && !document.hidden }, { threshold: 0.05 })
    seen.observe(el)
    const hidden = () => { active = !document.hidden }
    document.addEventListener('visibilitychange', hidden)
    setReady(true)
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(opening); watch.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', hidden)
      scene.current = null
      s.dispose()
      setReady(false)
    }
  }, [world, universe, discipline])

  useEffect(() => { scene.current?.setState(state, statuses) }, [state, statuses, ready])

  const who = hero ? JSON.stringify({ c: hero.character, s: hero.style }) : ''
  useEffect(() => {
    const s = scene.current
    if (!s || !hero) return
    let gone = false, actor: Actor | null = null
    createActor(hero.character, styleOf(hero.style).build, hero.style?.wear).then((a) => {
      if (gone || scene.current !== s) { a.dispose(); return }
      actor = a
      a.setStyle(hero.style)
      s.setHero(a, glow)
    }, () => {})
    return () => { gone = true; if (actor) { if (scene.current === s) s.setHero(null); actor.dispose() } }
  }, [who, glow, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!handle) return
    handle.current = {
      lookAt: (id) => scene.current?.lookAt(id),
      standBack: () => { const s = scene.current; if (s) { s.sendHero(null); s.zoom(-9) } },
      arrive: (id) => scene.current?.arrive(id) ?? Promise.resolve(),
      place: (id) => scene.current?.place(id) ?? { x: 0, y: 0 },
    }
  }, [handle, ready])

  // One finger travels; two come nearer or stand back.
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const moved = useRef(0), spread = useRef(0), lastTap = useRef(0)
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-black" data-world2={discipline}>
      <canvas
        ref={canvas} role="img" aria-label="Your world" className={cx('block h-full w-full touch-none transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}
        onPointerDown={(e) => { if (fingers.current.size === 0) moved.current = 0; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); spread.current = 0; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a pointer that is already gone */ } }}
        onPointerMove={(e) => {
          const was = fingers.current.get(e.pointerId)
          if (!was) return
          const all = fingers.current
          if (all.size >= 2) {
            all.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const [a, b] = [...all.values()], apart = Math.hypot(a.x - b.x, a.y - b.y)
            if (spread.current) scene.current?.zoom((apart - spread.current) / 220)
            spread.current = apart
            moved.current = 99
            return
          }
          scene.current?.pan(e.clientX - was.x, e.clientY - was.y)
          moved.current += Math.abs(e.clientX - was.x) + Math.abs(e.clientY - was.y)
          all.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerUp={(e) => { fingers.current.delete(e.pointerId); spread.current = 0 }}
        onPointerCancel={(e) => { fingers.current.delete(e.pointerId); moved.current = 99 }}
        // Chosen on the click that ends the touch, so that what opens for it is not under that click.
        onClick={(e) => {
          if (moved.current > 8) return
          const r = e.currentTarget.getBoundingClientRect()
          const id = scene.current?.pick(e.clientX - r.left, e.clientY - r.top) ?? null
          const now = performance.now()
          if (!id && now - lastTap.current < 320) scene.current?.toggleZoom()
          lastTap.current = now
          if (id) scene.current?.lookAt(id)
          latest.current.onChoose(id)
        }}
        onWheel={(e) => { if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2 && e.shiftKey) scene.current?.zoom(-e.deltaY / 300); else scene.current?.pan(-e.deltaX * 0.7, -e.deltaY * 0.7) }}
      />
      {failed && <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-[13px] text-white/70">This device could not start the 3D view.</div>}
      <div ref={labels} className="pointer-events-none absolute inset-0" aria-hidden="true">
        {world.islands.map((island) => (
          <div key={island.id} data-spot={island.spots[0]} data-sign="1" data-state={state.states[island.spots[0]]} className="absolute top-0 left-0 opacity-0 transition-opacity duration-300 will-change-transform">
            <span className="rounded-full border border-white/20 bg-black/45 px-2.5 py-1 font-mono text-[9px] tracking-[0.16em] whitespace-nowrap text-white/85 uppercase backdrop-blur-sm">{island.name}</span>
          </div>
        ))}
        {world.spots.map((p) => {
          const st = state.states[p.skill.id]
          return (
            <div key={p.skill.id} data-spot={p.skill.id} data-state={st} className="absolute top-0 left-0 w-[112px] text-center opacity-0 transition-opacity duration-300 will-change-transform [text-shadow:0_1px_6px_rgba(0,0,0,0.95)]">
              <div className={cx('text-[11px] leading-[1.15] font-medium', st === 'locked' ? 'text-white/60' : 'text-white')}>{p.skill.label[0]}</div>
              <div className={cx('mt-0.5 font-mono text-[9px] tracking-[0.04em]', st === 'mastered' ? 'text-white/80' : 'text-white/55')}>{p.skill.label[1]}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
