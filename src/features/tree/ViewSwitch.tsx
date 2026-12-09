import { cx } from '@/lib/format'

/** How the skills are shown: the world (3D), or the plain tree (2D). */
export type SkillsView = 'world' | 'tree'

const NAMES: Record<SkillsView, [string, string]> = { world: ['3D', 'Show the skills as a world'], tree: ['2D', 'Show the skills as a plain tree'] }

/**
 * The one switch between the world and the tree, the same in both. `over`: it lies over the world, which is dark
 * whatever the theme.
 */
export function ViewSwitch({ view, onChange, over }: { view: SkillsView; onChange: (view: SkillsView) => void; over?: boolean }) {
  return (
    <div role="group" aria-label="How the skills are shown" data-view-switch={view} className={cx('pointer-events-auto inline-flex shrink-0 rounded-full border p-0.5', over ? 'border-white/15 bg-black/35 backdrop-blur-md' : 'border-line bg-surface')}>
      {(['world', 'tree'] as const).map((v) => (
        <button
          key={v} data-view={v} aria-pressed={view === v} aria-label={NAMES[v][1]} onClick={() => { if (view !== v) onChange(v) }}
          className={cx('pressable h-8 rounded-full px-3 text-[12px] font-semibold', view === v ? (over ? 'bg-white text-black' : 'bg-ink text-bg') : over ? 'text-white/75' : 'text-ink-2')}
        >
          {NAMES[v][0]}
        </button>
      ))}
    </div>
  )
}
