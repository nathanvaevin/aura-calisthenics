import { useState } from 'react'
import type { DisciplineId } from '@/domain/types'
import { useStore } from '@/data/store'
import WorldPage from '@/features/world/WorldPage'
import { SkillTree } from './SkillTree'
import type { SkillsView } from './ViewSwitch'

/**
 * The Skills tab. It opens on the world (3D): the owner's decision, 2026-12-09, in place of the tree. The tree (2D)
 * is one switch away, and the switch brings the world back; which of the two this device shows is kept on it
 * (`settings.skillsView`). Both show the same skills from the same data and open the same sheet.
 *
 * A device that cannot draw the world is given the tree, and told why in one line.
 */
export function Skills() {
  const chosen = useStore((s) => s.settings.skillsView)
  const setSettings = useStore((s) => s.setSettings)
  const [failed, setFailed] = useState(false)
  /** The discipline that was open, taken along when the view changes. */
  const [carry, setCarry] = useState<DisciplineId | undefined>()
  const show = (view: SkillsView, discipline: DisciplineId) => { setCarry(discipline); setSettings({ skillsView: view === 'tree' ? 'tree' : undefined }) }

  if (chosen !== 'tree' && !failed) return <WorldPage start={carry} onPlain={(d) => show('tree', d)} onFail={(d) => { setCarry(d); setFailed(true) }} />
  return <SkillTree start={carry} onWorld={failed ? undefined : (d) => show('world', d)} note={failed ? 'This device could not start the 3D view, so this is the plain one.' : undefined} />
}
