/**
 * Records for the sample world, so the hub can be looked at with something in it. They live in the sample world's
 * own scope (`aura:hub:v1:sample`), are never sent to a server and never sit beside real records.
 */
import { useHub } from './hubStore'

export function seedSample() {
  const hub = useHub.getState()
  if (hub.scope !== 'sample' || hub.items.length) return
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
  const campaign = hub.create('campaign', { title: 'The Why Behind Movement', status: 'running', priority: 3, data: { type: 'research', objective: 'Learn why athletes train and which universes pull them in, from about 40 of them.', who: 'The athletes of the four courses, and anyone they pass the link to', start: day(-6), end: day(22), study: 'why-1' } })
  const project = hub.create('project', { title: 'A reminder the evening before a session', status: 'building', priority: 2, due: day(14), data: { objective: 'More athletes do the first session of the week.' } })
  hub.create('task', { title: 'Write the words of the reminder', parentId: project, status: 'done' })
  hub.create('task', { title: 'Decide who gets it', parentId: project, priority: 2, due: day(3) })
  hub.create('task', { title: 'Try it with one course', parentId: project, due: day(10) })
  hub.create('milestone', { title: 'First course has had it for two weeks', parentId: project, due: day(21) })
  hub.create('decision', { title: 'Evening before, or the morning of the session?', parentId: project, priority: 2, data: { options: 'The evening before leaves time to plan. The morning is closer to the session.' } })
  const experiment = hub.create('experiment', { title: 'Does the reminder bring people to the first session?', data: { problem: 'The first session of the week is done less often than the others.', hypothesis: 'With a reminder the evening before, a larger share of athletes finishes a session in the week.', change: 'One course gets a reminder the evening before its first session.', metric: 'activeShare', target: 'all', days: 28 } })
  const insight = hub.create('insight', { title: 'Several athletes say time is what gets in the way', body: 'Heard in class, and it is the answer given most in the research so far.', data: { basis: 'hypothesis', source: 'own', refs: [{ type: 'question', id: 'hard', label: 'What gets in the way?' }] } })
  hub.link(insight, project)
  hub.link(project, experiment)
  hub.link(campaign, project, 'related')
}
