import { useEffect, useRef, useState } from 'react'
import type { DisciplineId } from '@/domain/types'
import type { SkillStatuses } from '@/domain/scoring/skills'
import { worldOf, type WorldState } from '@/domain/world'
import type { PerformerSpec } from '../player'
import { createActor, type Actor } from '../character'
import { styleOf } from '../styles'
import { WorldScene } from './scene'
import { skinOf, type WorldSkin } from './skins'
import { cx } from '@/lib/format'

export interface WorldHandle {
  /** The world this is a handle on: a page that changes world has the earlier one's for a moment. */
  discipline: DisciplineId
  /** Goes to a stone. */
  lookAt: (skillId: string) => void
  /** A skill just reached: goes to its stone and stands a light on it. */
  ascend: (skillId: string) => void
  /** From the foot of the world to its top, slowly. */
  climb: () => void
}

/**
 * A discipline's world on screen: the drawn world (`scene.ts`), what is written under each stone, and a finger on it.
 * Dragging goes up and down the world and turns it a little; touching a stone opens it (`onOpen`).
 *
 * It fills its parent. `hero` is the athlete's own character as a stage would be given it (`performerOf`); it stands
 * on the stone the athlete has reached. This file brings in the 3D engine: load it lazily.
 */
export default function World3D({ discipline, state, statuses, hero, glow, onOpen, handle, start, skin, onFail }: {
  discipline: DisciplineId
  state: WorldState
  statuses: SkillStatuses
  hero?: PerformerSpec
  /** The colour of the light the character stands in: their Aura's. */
  glow?: string
  onOpen: (skillId: string) => void
  /** Given the handle once the world is drawn, and nothing (`null`) until then. */
  handle?: React.Ref<WorldHandle | null>
  /** This device could not start the 3D view. */
  onFail?: () => void
  /** The stone to open on. Left out: where the athlete stands. */
  start?: string
  /** The look of the world, where it is not the universe's own (a universe being sketched). */
  skin?: WorldSkin
}) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null)
  const scene = useRef<WorldScene | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const world = worldOf(discipline)
  const universe = hero?.style?.universe ?? 'aura'
  const latest = useRef({ state, statuses, onOpen, start, onFail })
  latest.current = { state, statuses, onOpen, start, onFail }

  useEffect(() => {
    const el = box.current, cv = canvas.current
    if (!el || !cv) return
    const css = getComputedStyle(el)
    const colourOf = (d: string) => css.getPropertyValue(`--d-${d}`).trim() || '#ffffff'
    let s: WorldScene
    try { s = new WorldScene(cv, world, skin ?? skinOf(universe), colourOf(discipline), colourOf) } catch { setFailed(true); latest.current.onFail?.(); return }
    scene.current = s
    if (import.meta.env.DEV) (window as unknown as { __world?: WorldScene }).__world = s
    const size = () => s.resize(el.clientWidth, el.clientHeight)
    size()
    s.setState(latest.current.state, latest.current.statuses, true)
    s.lookAt(latest.current.start ?? latest.current.state.here, true)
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
      // What is written under each stone follows it.
      const list = labels.current?.children
      if (list) for (let i = 0; i < list.length; i++) {
        const node = list[i] as HTMLElement
        s.place(node.dataset.spot!, at)
        const far = node.dataset.state === 'far'
        const shown = at.seen > 0.6 && !far
        node.style.opacity = shown ? '1' : '0'
        // A chain's name hangs under its first stone; a skill's name sits just under its own.
        if (shown) node.style.transform = `translate(${at.x.toFixed(1)}px, ${(at.y + at.near * (node.dataset.sign ? 0.62 : 0.2)).toFixed(1)}px) translate(-50%, 0)`
      }
    }
    raf = requestAnimationFrame(frame)
    const seen = new IntersectionObserver(([e]) => { active = e.isIntersecting && !document.hidden }, { threshold: 0.05 })
    seen.observe(el)
    const hidden = () => { active = !document.hidden }
    document.addEventListener('visibilitychange', hidden)
    setReady(true)
    return () => {
      cancelAnimationFrame(raf); watch.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', hidden)
      scene.current = null
      s.dispose()
      setReady(false)
    }
  }, [world, universe, discipline])

  useEffect(() => { scene.current?.setState(state, statuses) }, [state, statuses, ready])

  // The athlete's own character, as their theme draws it and in what they have on.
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
    const h: WorldHandle | null = ready ? { discipline, lookAt: (id) => scene.current?.lookAt(id), ascend: (id) => scene.current?.ascend(id), climb: () => scene.current?.climb() } : null
    if (typeof handle === 'function') handle(h); else (handle as React.RefObject<WorldHandle | null>).current = h
  }, [handle, ready, discipline])

  const drag = useRef<{ x: number; y: number; moved: number } | null>(null)
  const moved = useRef(0)
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-black" data-world={discipline}>
      <canvas
        ref={canvas} role="img" aria-label="Your world" className={cx('block h-full w-full touch-none transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; scene.current?.pan(e.clientX - d.x, e.clientY - d.y); d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); d.x = e.clientX; d.y = e.clientY }}
        onPointerUp={() => { moved.current = drag.current?.moved ?? 99; drag.current = null }}
        onPointerCancel={() => { moved.current = 99; drag.current = null }}
        // Opened on the click that ends the touch, not on the finger leaving: a sheet that opened sooner would be under that click, and close again.
        onClick={(e) => {
          if (moved.current > 8) return
          const r = e.currentTarget.getBoundingClientRect()
          const id = scene.current?.pick(e.clientX - r.left, e.clientY - r.top)
          if (id) latest.current.onOpen(id)
        }}
        onWheel={(e) => scene.current?.pan(-e.deltaX * 0.6, -e.deltaY * 0.6)}
      />
      {failed && <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-[13px] text-white/70">This device could not start the 3D view.</div>}
      {/* What each stone is, written under it. Not for touching: the stone is. */}
      <div ref={labels} className="pointer-events-none absolute inset-0" aria-hidden="true">
        {world.islands.map((island) => (
          <div key={island.id} data-spot={island.spots[0]} data-sign="1" data-state={state.states[island.spots[0]]} className="absolute top-0 left-0 opacity-0 transition-opacity duration-300 will-change-transform">
            <span className="rounded-full border border-white/20 bg-black/45 px-2 py-[3px] font-mono text-[8.5px] tracking-[0.14em] whitespace-nowrap text-white/80 uppercase backdrop-blur-sm">{island.name}</span>
          </div>
        ))}
        {world.spots.map((p) => {
          const st = state.states[p.skill.id]
          return (
            <div key={p.skill.id} data-spot={p.skill.id} data-state={st} className="absolute top-0 left-0 w-[104px] text-center opacity-0 transition-opacity duration-300 will-change-transform [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
              <div className={cx('text-[10.5px] leading-[1.15] font-medium', st === 'locked' ? 'text-white/55' : 'text-white')}>{p.skill.label[0]}</div>
              <div className={cx('mt-0.5 font-mono text-[9px] tracking-[0.04em]', st === 'mastered' ? 'text-white/75' : 'text-white/55')}>{p.skill.label[1]}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
