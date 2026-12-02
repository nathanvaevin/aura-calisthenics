import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { cx } from '@/lib/format'

/**
 * A dial at the edge of the screen: half a disc, its centre on the right edge,
 * turned with a finger to choose one of a few values (the owner's design,
 * 2026-12-02, for the seconds before a clock starts). The value at the pointer
 * is the one chosen; it is chosen as the disc turns, so letting go is enough,
 * and a touch anywhere else closes it.
 *
 * Lives inside a positioned parent (`absolute inset-0`), so on a wide screen it
 * stays with the column it belongs to. Its geometry is in px on purpose: it is
 * drawn by angle and radius, and a finger's travel is measured against it.
 */

const R = 156 // the disc
const TRACK = 112 // where the numbers ride
const STEP = 25 // degrees between two values
const PER = (TRACK * STEP * Math.PI) / 180 // a finger's travel for one step, along the track

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function EdgeDial({ label, hint, options, value, onChange, onClose, y, unit = 's', onStep }: {
  /** What is being chosen, read beside the pointer. */
  label: string
  hint?: string
  options: number[]
  value: number
  onChange: (v: number) => void
  onClose: () => void
  /** Where the dial's centre sits, in px from the top of the parent. */
  y: number
  unit?: string
  /** Each time the pointer passes onto another value (a sound, say). */
  onStep?: () => void
}) {
  const at = Math.max(0, options.indexOf(value))
  // How far the disc has turned, as a position among the options: 2.4 is between the third and the fourth.
  const [pos, setPos] = useState(at)
  const live = useRef({ pos: at, chosen: at, drag: null as null | { y: number; pos: number; moved: number }, frame: 0 })

  const choose = (p: number) => {
    const i = Math.max(0, Math.min(options.length - 1, Math.round(p)))
    if (i === live.current.chosen) return
    live.current.chosen = i
    onStep?.()
    onChange(options[i])
  }
  const set = (p: number) => { live.current.pos = p; setPos(p); choose(p) }
  /** Turn to a value and rest there. */
  const settle = (to: number) => {
    cancelAnimationFrame(live.current.frame)
    const target = Math.max(0, Math.min(options.length - 1, Math.round(to)))
    if (reduced()) return set(target)
    const from = live.current.pos, start = performance.now(), span = 160 + 60 * Math.min(3, Math.abs(target - from))
    const run = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / span))
      set(from + (target - from) * (1 - Math.pow(1 - t, 3)))
      if (t < 1) live.current.frame = requestAnimationFrame(run)
    }
    live.current.frame = requestAnimationFrame(run)
  }
  useEffect(() => () => cancelAnimationFrame(live.current.frame), [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); settle(Math.round(live.current.pos) + 1) }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); settle(Math.round(live.current.pos) - 1) }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  // Past either end the disc gives a little and comes back.
  const give = (p: number) => {
    const last = options.length - 1
    return p < 0 ? p * 0.3 : p > last ? last + (p - last) * 0.3 : p
  }
  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(live.current.frame)
    live.current.drag = { y: e.clientY, pos: live.current.pos, moved: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const d = live.current.drag
    if (!d) return
    const dy = e.clientY - d.y
    d.moved = Math.max(d.moved, Math.abs(dy))
    // The numbers follow the finger: pushed up, the ones below come to the pointer.
    set(give(d.pos - dy / PER))
  }
  const up = (e: React.PointerEvent) => {
    const d = live.current.drag
    if (!d) return
    live.current.drag = null
    if (d.moved < 6) {
      // A touch that did not move: on a number, the disc turns to it. The disc holds the pointer, so the number is found by where it was touched.
      const box = e.currentTarget.getBoundingClientRect()
      const dx = e.clientX - (box.left + R), dy = e.clientY - (box.top + R)
      const far = Math.hypot(dx, dy)
      if (dx < 0 && Math.abs(far - TRACK) < 30) return settle(live.current.pos + (Math.atan2(dy, -dx) * 180) / Math.PI / STEP)
    }
    settle(live.current.pos)
  }

  const chosen = Math.max(0, Math.min(options.length - 1, Math.round(pos)))
  // The rim's marks turn with the disc: one for each value, a fine one between.
  const marks: { a: number; major: boolean }[] = []
  for (let k = -1; k <= (options.length - 1) * 2 + 1; k++) marks.push({ a: (k / 2 - pos) * STEP, major: k % 2 === 0 && k >= 0 && k <= (options.length - 1) * 2 })
  const still = reduced()

  return (
    <div className="absolute inset-0 z-30 overflow-hidden" data-edge-dial>
      <motion.button
        aria-label="Close" className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[7px]"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        onClick={onClose}
      />
      <motion.div
        className="absolute right-0" style={{ top: y, width: R, height: 0 }}
        initial={still ? { opacity: 0 } : { x: R * 0.5, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={still ? { opacity: 0 } : { x: R * 0.5, opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 320, mass: 0.8 }}
      >
        {/* What the pointer is pointing at, read as one line: the label, the pointer, the value. */}
        {/* On a plate of its own, so it reads over whatever the page shows behind it, in every theme. */}
        <div className="pointer-events-none absolute flex justify-end" style={{ right: R + 16, top: -25, width: 200 }}>
          <div className="rounded-2xl border border-line bg-(--stage)/85 px-3.5 py-2 text-right text-ink shadow-(--shadow-pop) backdrop-blur-xl">
            <div className="font-mono text-[10.5px] tracking-[0.14em] uppercase">{label}</div>
            {hint && <div className="mt-0.5 text-[11.5px] text-ink-3">{hint}</div>}
          </div>
        </div>

        <div
          role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical"
          aria-valuemin={options[0]} aria-valuemax={options[options.length - 1]} aria-valuenow={options[chosen]} aria-valuetext={`${options[chosen]} seconds`}
          className="absolute touch-none rounded-full border border-line-strong bg-(--stage)/85 shadow-(--shadow-pop) outline-none backdrop-blur-xl select-none"
          style={{ left: 0, top: -R, width: R * 2, height: R * 2, cursor: 'grab' }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        >
          <svg width={R * 2} height={R * 2} viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className="pointer-events-none absolute inset-0" aria-hidden="true">
            {/* The track the numbers ride on, and the quiet inner edge of the disc. */}
            <circle r={TRACK + 27} fill="none" stroke="var(--line)" />
            <circle r={TRACK - 27} fill="none" stroke="var(--line)" />
            {marks.filter((m) => Math.abs(m.a) < 96).map((m, i) => {
              const rad = (m.a * Math.PI) / 180, inner = R - (m.major ? 13 : 8)
              return <line key={i} x1={-Math.cos(rad) * inner} y1={Math.sin(rad) * inner} x2={-Math.cos(rad) * (R - 3)} y2={Math.sin(rad) * (R - 3)} stroke="var(--text)" strokeOpacity={(m.major ? 0.5 : 0.22) * Math.max(0, 1 - Math.abs(m.a) / 96)} strokeWidth={m.major ? 1.4 : 1} strokeLinecap="round" />
            })}
            {/* The pointer: where the chosen value stands. */}
            <path d={`M ${-R + 1} -6 L ${-R + 11} 0 L ${-R + 1} 6 Z`} fill="var(--accent)" />
            <path d={`M ${-Math.cos(0.2) * (TRACK + 27)} ${-Math.sin(0.2) * (TRACK + 27)} A ${TRACK + 27} ${TRACK + 27} 0 0 0 ${-Math.cos(0.2) * (TRACK + 27)} ${Math.sin(0.2) * (TRACK + 27)}`} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
          </svg>

          {options.map((o, k) => {
            const a = (k - pos) * STEP
            if (Math.abs(a) > 92) return null
            const rad = (a * Math.PI) / 180
            const near = Math.max(0, 1 - Math.abs(k - pos)) // 1 at the pointer, 0 one step away
            const on = k === chosen
            return (
              <span
                key={o} data-dial-option={o} data-on={on}
                className={cx('display num pointer-events-none absolute flex h-11 w-14 items-center justify-center leading-none', on ? 'text-(--accent)' : 'text-ink-2')}
                style={{
                  left: R - Math.cos(rad) * TRACK - 28, top: R + Math.sin(rad) * TRACK - 22,
                  fontSize: 17 + 19 * near, opacity: Math.max(0, 1 - Math.pow(Math.abs(a) / 92, 1.6)) * (0.5 + 0.5 * near),
                }}
              >
                {o}
                {/* The unit belongs to the value chosen; the others are plain numbers. */}
                <span className="ml-0.5 self-end pb-[0.4em] font-sans text-[0.4em] font-medium" style={{ opacity: 0.75 * near, width: `${0.5 * near}em`, overflow: 'hidden' }}>{unit}</span>
              </span>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}
