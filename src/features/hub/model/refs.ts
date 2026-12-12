/** Where a reference leads in the hub: the thing a finding, an insight or a recommendation rests on, opened. */
import type { Ref } from './types'

export function refHref(ref: Ref, study = 'why-1'): string | null {
  switch (ref.type) {
    case 'athlete': return `/hub/athletes/${ref.id}`
    case 'course': return `/hub/analytics?group=course:${ref.id}`
    case 'assessment': return '/hub/analytics'
    case 'metric': return `/hub/analytics#${ref.id}`
    case 'response': return `/hub/research/${study}/${ref.id}`
    case 'question': return `/hub/research/${study}?tab=questions&q=${ref.id}`
    case 'world': return `/hub/research/${study}?tab=worlds`
    case 'study': return `/hub/research/${ref.id}`
    case 'item': return `/hub/item/${ref.id}`
    default: return null
  }
}

export const REF_WORD: Record<Ref['type'], string> = { metric: 'Measurement', athlete: 'Athlete', course: 'Course', assessment: 'Assessment', response: 'Response', question: 'Question', world: 'Universe', item: 'Record', study: 'Research' }
