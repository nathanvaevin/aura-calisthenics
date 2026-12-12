/** What the hub reads from the app's store, as one snapshot, and whose records the hub's own store holds. */
import { useEffect, useMemo } from 'react'
import { useStore } from '@/data/store'
import type { Snapshot } from '../model/types'
import { useHub } from './hubStore'
import { seedSample } from './hubSample'

/**
 * The owner's athletes and what they did, as the device holds it now. The owner's own training is left out: the hub
 * is about the people they coach. Read only: the hub never writes any of this.
 */
export function useSnapshot(): Snapshot {
  const meId = useStore((s) => s.meId), sample = useStore((s) => s.demo)
  const athletes = useStore((s) => s.athletes), logs = useStore((s) => s.logs), evidence = useStore((s) => s.evidence)
  const courses = useStore((s) => s.courses), enrollments = useStore((s) => s.enrollments), feedback = useStore((s) => s.feedback)
  const assessments = useStore((s) => s.assessments), participants = useStore((s) => s.participants)
  return useMemo(() => {
    const list = Object.values(athletes).filter((a) => a.id !== meId), ids = new Set(list.map((a) => a.id))
    return {
      now: new Date(), sample, meId, athletes: list,
      logs: logs.filter((l) => l.finishedAt && ids.has(l.athleteId)),
      evidence: evidence.filter((e) => ids.has(e.athleteId)),
      courses, enrollments: enrollments.filter((e) => ids.has(e.athleteId)), feedback, assessments, participants,
    }
  }, [meId, sample, athletes, logs, evidence, courses, enrollments, feedback, assessments, participants])
}

/** Whose hub records this device shows: the signed-in account's, the sample world's, or this device's own. */
export function useHubScope(): string {
  const scope = useStore((s) => (s.demo ? 'sample' : s.cloudUid ?? 'local'))
  const open = useHub((s) => s.open)
  useEffect(() => { open(scope); if (scope === 'sample') seedSample() }, [open, scope])
  return scope
}
