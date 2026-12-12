/**
 * What every page of the hub is built from: tiles, charts, tables, filters, form parts. The hub is shown the
 * standard way (Aura Dark), so the chart colours are chosen for that surface: a fixed order of hues, checked for
 * colour-blind readers, never cycled; text stays in the text colours and a mark beside it carries the colour.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Info } from 'lucide-react'
import { cx } from '@/lib/format'
import type { Course } from '@/domain/types'
import { BASIS, show, type Basis, type Group, type Measure, type MetricDef, type Range, type Unit } from './model/types'
import { PRESETS, rangeLabel, rangeOf, type PresetId } from './model/time'

/** Series colours, in this order, for the dark surface. A fifth series and beyond is folded into "Other". */
export const SERIES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23'] as const
const GRID = 'rgba(255,255,255,0.09)'

// ── Page furniture ───────────────────────────────────────────────────────

export function Page({ title, eyebrow, actions, children, lead }: { title: ReactNode; eyebrow?: ReactNode; actions?: ReactNode; children: ReactNode; lead?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 pb-24 lg:px-8 lg:pt-8" data-hub-page>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {eyebrow && <div className="font-mono text-[10.5px] tracking-[0.14em] text-ink-3 uppercase">{eyebrow}</div>}
          <h1 className="mt-1 text-[24px] leading-tight font-medium tracking-tight lg:text-[28px]">{title}</h1>
          {lead && <p className="mt-1.5 max-w-[640px] text-[13.5px] text-ink-2">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="mt-5 space-y-5 lg:mt-7 lg:space-y-6">{children}</div>
    </div>
  )
}

export function Panel({ title, right, children, how, className, id }: { title?: ReactNode; right?: ReactNode; children: ReactNode; how?: ReactNode; className?: string; id?: string }) {
  return (
    <section className={cx('card p-4 lg:p-5', className)} data-panel={id}>
      {(title || right) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-1.5 text-[14.5px] font-medium">{title}{how && <How>{how}</How>}</h2>
          {right && <div className="flex shrink-0 items-center gap-2 text-[12px] text-ink-3">{right}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

/** How a number is calculated: one touch away from the number, never further. */
export function How({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(!open) }} onBlur={() => setOpen(false)} aria-label="How this is calculated" aria-expanded={open} data-how className="grid h-5 w-5 place-items-center rounded-full text-ink-3 hover:text-ink">
        <Info size={13} />
      </button>
      {open && <span role="note" data-how-text className="absolute top-6 left-0 z-30 w-[260px] rounded-[10px] border border-line-strong bg-surface-3 p-3 text-[12px] leading-relaxed font-normal text-ink-2 shadow-xl">{children}</span>}
    </span>
  )
}

const BASIS_DOT: Record<Basis, string> = { measured: SERIES[0], self: SERIES[3], estimated: 'var(--text-3)', research: SERIES[2], pattern: SERIES[4], hypothesis: SERIES[1], action: SERIES[5] }

/** How something is known, said in a word beside it. Never colour alone: the word is always there. */
export function BasisTag({ basis, title }: { basis: Basis; title?: string }) {
  return (
    <span data-basis={basis} title={title ?? BASIS[basis].line} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2 py-[3px] font-mono text-[9.5px] tracking-[0.1em] text-ink-2 uppercase">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: BASIS_DOT[basis] }} />{BASIS[basis].label}
    </span>
  )
}

export function SampleNote({ children }: { children?: ReactNode }) {
  return <div data-sample className="rounded-[10px] border border-warn/40 bg-warn/10 px-3.5 py-2.5 text-[12.5px] text-ink-2"><b className="font-medium text-ink">Sample data.</b> {children ?? 'This is the sample world. Nothing here is a real athlete or a real answer.'}</div>
}

export function Note({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'warn' }) {
  return <div className={cx('rounded-[10px] border px-3.5 py-2.5 text-[12.5px] text-ink-2', tone === 'warn' ? 'border-warn/40 bg-warn/10' : 'border-line bg-surface-2')}>{children}</div>
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="rounded-[12px] border border-dashed border-line px-4 py-8 text-center" data-empty><div className="text-[14px] font-medium">{title}</div>{children && <p className="mx-auto mt-1 max-w-[420px] text-[12.5px] text-ink-3">{children}</p>}{action && <div className="mt-3 flex justify-center">{action}</div>}</div>
}

// ── Figures ──────────────────────────────────────────────────────────────

/** A change against the period before. Colour says whether it is the good direction; the arrow and sign say which. */
export function Delta({ diff, unit, upGood, vs = 'the period before' }: { diff: number | null; unit: Unit; upGood: boolean | null; vs?: string }) {
  if (diff === null) return null
  const flat = Math.abs(diff) < 0.05
  const good = upGood === null || flat ? null : diff > 0 === upGood
  return (
    <span data-delta title={`Against ${vs}`} className={cx('inline-flex items-center gap-0.5 text-[11.5px]', good === null ? 'text-ink-3' : good ? 'text-good' : 'text-warn')}>
      {flat ? null : diff > 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}{flat ? 'no change' : show(diff, unit === 'percent' ? 'points' : unit, true)}{!flat && unit === 'percent' ? ' pts' : ''}
    </span>
  )
}

/** A stat tile: what it is, the number, how it changed, and how it is known and calculated. */
export function Tile({ def, measure, diff, trend, onClick, label }: { def: Pick<MetricDef, 'id' | 'name' | 'unit' | 'basis' | 'how' | 'upGood'>; measure: Measure; diff?: number | null; trend?: (number | null)[]; onClick?: () => void; label?: string }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} data-tile={def.id} className={cx('card flex min-w-0 flex-col p-3.5 text-left lg:p-4', onClick && 'pressable')}>
      <span className="flex items-start justify-between gap-2">
        <span className="text-[12px] leading-snug text-ink-2">{label ?? def.name}</span>
        <How>{def.how}</How>
      </span>
      <span className="mt-1.5 flex items-baseline gap-2">
        <span className="text-[26px] leading-none font-medium tracking-tight" data-value>{show(measure.value, def.unit)}</span>
        {measure.of !== undefined && def.unit === 'count' && measure.value !== null && <span className="text-[12px] text-ink-3">of {measure.of}</span>}
        {def.unit === 'perWeek' && measure.value !== null && <span className="text-[12px] text-ink-3">a week</span>}
      </span>
      <span className="mt-1.5 flex min-h-[18px] items-center justify-between gap-2">
        {measure.value === null ? <span className="text-[11.5px] leading-snug text-ink-3">{measure.note ?? 'No data.'}</span> : diff !== undefined ? <span><Delta diff={diff} unit={def.unit} upGood={def.upGood} /></span> : <span />}
        {trend && trend.some((v) => v !== null) && <Spark points={trend} />}
      </span>
      {def.basis !== 'measured' && <span className="mt-2"><BasisTag basis={def.basis} /></span>}
    </Tag>
  )
}

export function Spark({ points, width = 64, height = 20 }: { points: (number | null)[]; width?: number; height?: number }) {
  const vals = points.map((p) => p ?? 0), max = Math.max(...vals, 1e-9), step = width / Math.max(points.length - 1, 1)
  const y = (v: number) => height - 2 - (v / max) * (height - 4)
  return (
    <svg width={width} height={height} aria-hidden className="shrink-0">
      <polyline fill="none" stroke="var(--text-3)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" points={vals.map((v, i) => `${i * step},${y(v)}`).join(' ')} />
      <circle cx={(points.length - 1) * step} cy={y(vals[vals.length - 1])} r={2.5} fill={SERIES[0]} />
    </svg>
  )
}

// ── Charts ───────────────────────────────────────────────────────────────

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el); setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Round axis steps: 0, 5, 10 … never more than five lines. */
export function ticks(max: number): number[] {
  if (max <= 0) return [0, 1]
  const raw = max / 4, pow = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const out: number[] = []
  for (let v = 0; v < max + step - 1e-9; v += step) out.push(Math.round(v * 100) / 100)
  return out
}

export interface Point { label: string; value: number | null; tip?: string }

function Tip({ x, y, children, width }: { x: number; y: number; children: ReactNode; width: number }) {
  const left = Math.min(Math.max(x - 80, 0), Math.max(width - 160, 0))
  return <div role="tooltip" data-tip className="pointer-events-none absolute z-20 w-[160px] rounded-[8px] border border-line-strong bg-surface-3 px-2.5 py-1.5 text-[11.5px] leading-snug text-ink shadow-xl" style={{ left, top: Math.max(y - 54, 0) }}>{children}</div>
}

/**
 * Columns over time, one series: a count a week, say. A period with no value draws nothing (it is not a zero).
 * `partial` marks the last column as a week still running.
 */
export function Columns({ points, unit = 'count', height = 180, partial, name }: { points: Point[]; unit?: Unit; height?: number; partial?: boolean; name: string }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const padL = 34, padB = 22, padT = 8
  const max = Math.max(...points.map((p) => p.value ?? 0), unit === 'percent' ? 100 : 1), ts = ticks(max), top = ts[ts.length - 1]
  const innerW = Math.max(w - padL - 4, 10), innerH = height - padB - padT, slot = innerW / Math.max(points.length, 1), bw = Math.min(24, Math.max(slot - 2, 2))
  const y = (v: number) => padT + innerH - (v / top) * innerH
  const every = Math.ceil(points.length / Math.max(Math.floor(innerW / 52), 1))
  return (
    <div ref={ref} className="relative" data-chart="columns" role="img" aria-label={`${name}: ${points.map((p) => `${p.label} ${show(p.value, unit)}`).join(', ')}`}>
      {w > 0 && (
        <svg width={w} height={height} onMouseLeave={() => setHover(null)}>
          {ts.map((t) => (<g key={t}><line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} /><text x={padL - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="var(--text-3)" style={{ fontVariantNumeric: 'tabular-nums' }}>{show(t, unit)}</text></g>))}
          {points.map((p, i) => {
            const x = padL + i * slot + (slot - bw) / 2, v = p.value
            const h = v === null ? 0 : Math.max(innerH - (y(v) - padT), v > 0 ? 2 : 0), r = Math.min(4, bw / 2, h)
            const last = partial && i === points.length - 1
            return (
              <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
                <rect x={padL + i * slot} y={padT} width={slot} height={innerH + padB} fill="transparent" />
                {v !== null && h > 0 && <path d={`M${x},${padT + innerH} v${-(h - r)} q0,${-r} ${r},${-r} h${bw - 2 * r} q${r},0 ${r},${r} v${h - r} z`} fill={SERIES[0]} opacity={hover === null || hover === i ? (last ? 0.55 : 1) : 0.45} />}
                {i % every === 0 && <text x={padL + i * slot + slot / 2} y={height - 6} textAnchor="middle" fontSize={10} fill="var(--text-3)">{p.label}</text>}
              </g>
            )
          })}
        </svg>
      )}
      {hover !== null && points[hover] && <Tip x={padL + hover * slot + slot / 2} y={points[hover].value === null ? height / 2 : y(points[hover].value!)} width={w}><b className="font-medium">{show(points[hover].value, unit)}</b>{unit === 'perWeek' ? ' a week' : ''} · {points[hover].label}{points[hover].tip && <span className="block text-ink-3">{points[hover].tip}</span>}{partial && hover === points.length - 1 && <span className="block text-ink-3">Week still running</span>}</Tip>}
    </div>
  )
}

export interface Row { id: string; label: string; value: number | null; n?: number; note?: string; color?: string; onClick?: () => void }

/** Horizontal bars, one for each thing compared: a number at the tip, the count it rests on beside the name. */
export function Bars({ rows, unit = 'count', max, name }: { rows: Row[]; unit?: Unit; max?: number; name: string }) {
  const top = max ?? Math.max(...rows.map((r) => r.value ?? 0), unit === 'percent' ? 100 : 1)
  return (
    <div className="space-y-2.5" data-chart="bars" role="list" aria-label={name}>
      {rows.map((r) => {
        const Tag = r.onClick ? 'button' : 'div'
        return (
          <Tag key={r.id} role="listitem" onClick={r.onClick} data-bar={r.id} title={r.note} className={cx('block w-full text-left', r.onClick && 'pressable rounded-[8px]')}>
            <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="min-w-0 truncate text-ink-2">{r.label}{r.n !== undefined && <span className="text-ink-3"> · n {r.n}</span>}</span>
              <span className="shrink-0 font-medium" style={{ fontVariantNumeric: 'tabular-nums' }}>{show(r.value, unit)}</span>
            </span>
            <span className="mt-1 block h-[8px] rounded-full bg-surface-3">
              {r.value !== null && r.value > 0 && <span className="block h-full rounded-full" style={{ width: `${Math.max((100 * r.value) / top, 1.5)}%`, background: r.color ?? SERIES[0] }} />}
            </span>
            {r.value === null && r.note && <span className="mt-0.5 block text-[11px] text-ink-3">{r.note}</span>}
          </Tag>
        )
      })}
    </div>
  )
}

export interface LineSeries { id: string; name: string; points: (number | null)[] }

/** Up to four lines over the same weeks, with a legend. Gaps where there is no value. */
export function Lines({ series, labels, unit = 'count', height = 200, name }: { series: LineSeries[]; labels: string[]; unit?: Unit; height?: number; name: string }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const shown = series.slice(0, 4)
  const padL = 34, padB = 22, padT = 8, n = labels.length
  const max = Math.max(...shown.flatMap((s) => s.points.map((p) => p ?? 0)), unit === 'percent' ? 100 : 1), ts = ticks(max), top = ts[ts.length - 1]
  const innerW = Math.max(w - padL - 10, 10), innerH = height - padB - padT
  const x = (i: number) => padL + (n > 1 ? (i * innerW) / (n - 1) : innerW / 2), y = (v: number) => padT + innerH - (v / top) * innerH
  const every = Math.ceil(n / Math.max(Math.floor(innerW / 52), 1))
  const path = (pts: (number | null)[]) => pts.reduce((d, v, i) => (v === null ? d : `${d}${d && pts[i - 1] !== null && pts[i - 1] !== undefined ? 'L' : 'M'}${x(i)},${y(v)}`), '')
  return (
    <div data-chart="lines">
      {shown.length > 1 && <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1" data-legend>{shown.map((s, i) => <span key={s.id} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-2"><span className="h-[3px] w-3.5 rounded-full" style={{ background: SERIES[i] }} />{s.name}</span>)}</div>}
      <div ref={ref} className="relative" role="img" aria-label={`${name}: ${shown.map((s) => `${s.name} ${s.points.map((p) => show(p, unit)).join(' ')}`).join('; ')}`}>
        {w > 0 && (
          <svg width={w} height={height} onMouseLeave={() => setHover(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left - padL) / innerW) * (n - 1))))) }}>
            {ts.map((t) => (<g key={t}><line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} /><text x={padL - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="var(--text-3)" style={{ fontVariantNumeric: 'tabular-nums' }}>{show(t, unit)}</text></g>))}
            {labels.map((l, i) => i % every === 0 && <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize={10} fill="var(--text-3)">{l}</text>)}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke="var(--line-strong)" strokeWidth={1} />}
            {shown.map((s, i) => <path key={s.id} d={path(s.points)} fill="none" stroke={SERIES[i]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
            {shown.map((s, i) => s.points.map((v, j) => v !== null && (j === hover || (j === n - 1 && hover === null)) && <circle key={`${s.id}${j}`} cx={x(j)} cy={y(v)} r={4} fill={SERIES[i]} stroke="var(--surface)" strokeWidth={2} />))}
          </svg>
        )}
        {hover !== null && <Tip x={x(hover)} y={padT + 60} width={w}><span className="text-ink-3">{labels[hover]}</span>{shown.map((s, i) => <span key={s.id} className="flex items-center justify-between gap-2"><span className="inline-flex min-w-0 items-center gap-1.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: SERIES[i] }} /><span className="truncate">{s.name}</span></span><b className="font-medium">{show(s.points[hover], unit)}</b></span>)}</Tip>}
      </div>
      {series.length > 4 && <p className="mt-1 text-[11px] text-ink-3">{series.length - 4} more not drawn: see the table.</p>}
    </div>
  )
}

/** One whole split into parts: a thin bar and a legend that names each part with its count. */
export function Split({ parts, name }: { parts: { id: string; label: string; count: number }[]; name: string }) {
  const total = parts.reduce((a, p) => a + p.count, 0)
  const shown = parts.length > 6 ? [...parts.slice(0, 5), { id: 'other', label: 'Other', count: parts.slice(5).reduce((a, p) => a + p.count, 0) }] : parts
  if (!total) return <p className="text-[12.5px] text-ink-3">Nothing to show.</p>
  return (
    <div data-chart="split" role="img" aria-label={`${name}: ${shown.map((p) => `${p.label} ${p.count}`).join(', ')}`}>
      <div className="flex h-[8px] gap-[2px] overflow-hidden rounded-full">{shown.map((p, i) => p.count > 0 && <span key={p.id} title={`${p.label}: ${p.count}`} style={{ width: `${(100 * p.count) / total}%`, background: p.id === 'other' ? 'var(--text-3)' : SERIES[i] }} />)}</div>
      <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5">{shown.map((p, i) => <span key={p.id} className="flex items-center justify-between gap-2 text-[12px]"><span className="inline-flex min-w-0 items-center gap-1.5 text-ink-2"><span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: p.id === 'other' ? 'var(--text-3)' : SERIES[i] }} /><span className="truncate">{p.label}</span></span><span className="shrink-0 text-ink" style={{ fontVariantNumeric: 'tabular-nums' }}>{p.count} · {Math.round((100 * p.count) / total)}%</span></span>)}</div>
    </div>
  )
}

// ── Table ────────────────────────────────────────────────────────────────

export interface Column<T> { id: string; head: string; cell: (row: T) => ReactNode; sort?: (row: T) => number | string | null; align?: 'right'; hideOnPhone?: boolean; width?: string }

/** A table that sorts on a touch of a column's head. A row with no value sorts last, whichever way. */
export function DataTable<T>({ rows, columns, rowKey, onRow, initial, empty }: { rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; onRow?: (row: T) => void; initial?: { id: string; dir: 1 | -1 }; empty?: ReactNode }) {
  const [sort, setSort] = useState(initial ?? null)
  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id)
    if (!col?.sort) return rows
    return rows.slice().sort((a, b) => {
      const x = col.sort!(a), y = col.sort!(b)
      if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1
      if (y === null || y === undefined) return -1
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort!.dir
    })
  }, [rows, columns, sort])
  if (!rows.length) return <>{empty ?? <Empty title="Nothing here yet" />}</>
  return (
    <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0" data-table>
      <table className="w-full border-separate border-spacing-0 text-[13px]">
        <thead>
          <tr>{columns.map((c) => (
            <th key={c.id} scope="col" style={{ width: c.width }} className={cx('border-b border-line py-2 pr-3 text-left font-mono text-[10px] font-normal tracking-[0.1em] whitespace-nowrap text-ink-3 uppercase', c.align === 'right' && 'text-right', c.hideOnPhone && 'hidden sm:table-cell')}>
              {c.sort ? <button data-sort={c.id} onClick={() => setSort((s) => (s?.id === c.id ? { id: c.id, dir: s.dir === 1 ? -1 : 1 } : { id: c.id, dir: 1 }))} className="inline-flex items-center gap-1 uppercase hover:text-ink">{c.head}{sort?.id === c.id && (sort.dir === 1 ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}</button> : c.head}
            </th>
          ))}</tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)} data-row={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={cx(onRow && 'cursor-pointer hover:bg-surface-2')}>
              {columns.map((c) => <td key={c.id} className={cx('border-b border-line/60 py-2.5 pr-3 align-middle', c.align === 'right' && 'text-right', c.hideOnPhone && 'hidden sm:table-cell')} style={c.align === 'right' ? { fontVariantNumeric: 'tabular-nums' } : undefined}>{c.cell(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Filters and form parts ───────────────────────────────────────────────

const control = 'h-9 rounded-[9px] border border-line bg-surface-2 px-3 text-[13px] text-ink outline-none focus:border-line-strong'

export function Select<T extends string>({ value, onChange, options, label, id, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string; id?: string; className?: string }) {
  return (
    <span className={cx('relative inline-flex', className)}>
      <select aria-label={label} data-select={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={cx(control, 'w-full appearance-none pr-8')}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-3" />
    </span>
  )
}

/** The period every number on a page is about. */
export function RangePick({ value, onChange }: { value: PresetId; onChange: (v: PresetId) => void }) {
  return <Select id="range" label="Period" value={value} onChange={onChange} options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
}

/** Whose numbers: everyone, or one course. */
export function GroupPick({ value, onChange, courses }: { value: Group; onChange: (v: Group) => void; courses: Course[] }) {
  return <Select<Group> id="group" label="Group" value={value} onChange={onChange} options={[{ value: 'all', label: 'All athletes' }, ...courses.map((c) => ({ value: `course:${c.id}` as Group, label: c.title }))]} />
}

/** The period and the group, kept while the hub is open, with the period as dates. */
export function useFilters(now: Date, earliest?: Date | null, start: PresetId = '28d') {
  const [preset, setPreset] = useState<PresetId>(start)
  const [group, setGroup] = useState<Group>('all')
  const range: Range = useMemo(() => rangeOf(preset, now, earliest), [preset, now, earliest])
  return { preset, setPreset, group, setGroup, range, label: rangeLabel(range) }
}

export function Button({ children, onClick, kind = 'plain', disabled, id, type = 'button', title }: { children: ReactNode; onClick?: () => void; kind?: 'plain' | 'primary' | 'quiet' | 'danger'; disabled?: boolean; id?: string; type?: 'button' | 'submit'; title?: string }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} data-btn={id} title={title} className={cx('pressable inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-medium whitespace-nowrap disabled:opacity-40',
      kind === 'primary' ? 'bg-ink text-bg' : kind === 'quiet' ? 'text-ink-2 hover:text-ink' : kind === 'danger' ? 'border border-warn/50 text-warn' : 'border border-line bg-surface-2 text-ink')}>{children}</button>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-[12px] text-ink-2">{label}</span>{children}{hint && <span className="mt-1 block text-[11.5px] text-ink-3">{hint}</span>}</label>
}

export function TextInput({ value, onChange, placeholder, id, type = 'text', onBlur }: { value: string; onChange: (v: string) => void; placeholder?: string; id?: string; type?: 'text' | 'date' | 'number'; onBlur?: () => void }) {
  return <input type={type} data-input={id} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder} className={cx(control, 'w-full')} />
}

export function TextArea({ value, onChange, placeholder, id, rows = 3, onBlur, style }: { value: string; onChange: (v: string) => void; placeholder?: string; id?: string; rows?: number; onBlur?: () => void; style?: CSSProperties }) {
  return <textarea data-input={id} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder} rows={rows} style={style} className="w-full rounded-[9px] border border-line bg-surface-2 px-3 py-2 text-[13px] leading-relaxed text-ink outline-none focus:border-line-strong" />
}

/** A status or a word in a pill. */
export function Pill({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'good' | 'warn' | 'quiet' }) {
  return <span className={cx('inline-flex shrink-0 items-center rounded-full border px-2 py-[2px] text-[11px] whitespace-nowrap', tone === 'good' ? 'border-good/40 text-good' : tone === 'warn' ? 'border-warn/50 text-warn' : tone === 'quiet' ? 'border-line text-ink-3' : 'border-line-strong text-ink-2')}>{children}</span>
}
