/**
 * The Aurathletics Management & Intelligence Hub (the owner's fifth and sixth briefs, 2026-12-12): one place to see
 * what happens on the platform, manage it, and decide what to improve. `/hub`, for an admin only, outside the
 * athlete's Shell, shown the standard way. Its rules are at the top of `model/types.ts`.
 */
import { Suspense, lazy, useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ArrowLeft, BarChart3, CalendarCheck, FlaskConical, FolderKanban, LayoutDashboard, Lightbulb, Megaphone, MessagesSquare, Settings2, Users } from 'lucide-react'
import { useIsAdmin } from '@/data/hooks'
import { cx } from '@/lib/format'
import { useHubScope, useSnapshot } from './data/useHubData'
import { startHubCloud, useHubCloud } from './data/hubCloud'
import { SampleNote } from './ui'

const Overview = lazy(() => import('./pages/Overview'))
const Week = lazy(() => import('./pages/Week'))
const Athletes = lazy(() => import('./pages/Athletes'))
const AthletePage = lazy(() => import('./pages/AthletePage'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Research = lazy(() => import('./pages/Research'))
const ResearchProject = lazy(() => import('./pages/ResearchProject'))
const ResponsePage = lazy(() => import('./pages/ResponsePage'))
const Insights = lazy(() => import('./pages/Insights'))
const Items = lazy(() => import('./pages/Items'))
const ItemPage = lazy(() => import('./pages/ItemPage'))
const System = lazy(() => import('./pages/System'))

/** The hub's sections, in the order they are used: look, understand, decide, do. */
export const SECTIONS = [
  { to: '/hub', end: true, label: 'Overview', icon: LayoutDashboard, group: 'See' },
  { to: '/hub/week', label: 'This week', icon: CalendarCheck, group: 'See' },
  { to: '/hub/athletes', label: 'Athletes', icon: Users, group: 'See' },
  { to: '/hub/analytics', label: 'Analytics', icon: BarChart3, group: 'See' },
  { to: '/hub/research', label: 'Research', icon: MessagesSquare, group: 'Understand' },
  { to: '/hub/insights', label: 'Insights', icon: Lightbulb, group: 'Understand' },
  { to: '/hub/campaigns', label: 'Campaigns', icon: Megaphone, group: 'Improve' },
  { to: '/hub/projects', label: 'Projects', icon: FolderKanban, group: 'Improve' },
  { to: '/hub/experiments', label: 'Experiments', icon: FlaskConical, group: 'Improve' },
  { to: '/hub/system', label: 'System', icon: Settings2, group: 'Improve' },
] as const

export default function Hub() {
  const admin = useIsAdmin()
  const navigate = useNavigate()
  const location = useLocation()
  const snap = useSnapshot()
  useHubScope()
  useEffect(() => { if (admin) startHubCloud() }, [admin])
  const cloud = useHubCloud((s) => s.status)
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])
  if (!admin) return <Navigate to="/" replace />

  const groups = [...new Set(SECTIONS.map((s) => s.group))]
  return (
    <div className="min-h-dvh bg-bg text-ink lg:flex" data-hub data-hub-cloud={cloud}>
      {/* Wide: the sections down the side. */}
      <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col border-r border-line bg-bg-2 px-3 py-5 lg:flex">
        <div className="px-2">
          <div className="font-mono text-[10px] tracking-[0.16em] text-ink-3 uppercase">Aurathletics</div>
          <div className="mt-0.5 text-[15px] leading-snug font-medium">Management &amp; Intelligence Hub</div>
        </div>
        <nav className="mt-5 flex-1 space-y-4 overflow-y-auto" aria-label="Hub sections">
          {groups.map((g) => (
            <div key={g}>
              <div className="px-2 pb-1 font-mono text-[9.5px] tracking-[0.14em] text-ink-3 uppercase">{g}</div>
              {SECTIONS.filter((s) => s.group === g).map((s) => (
                <NavLink key={s.to} to={s.to} end={'end' in s} data-hub-nav={s.to} className={({ isActive }) => cx('flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13.5px]', isActive ? 'bg-surface-2 text-ink' : 'text-ink-2 hover:text-ink')}>
                  <s.icon size={16} className="shrink-0" />{s.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button onClick={() => navigate('/profile')} data-hub-back className="pressable mt-3 flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft size={15} />Back to the app</button>
      </aside>

      {/* Phone: the sections in a row that scrolls, under the name. */}
      <div className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
          <button onClick={() => navigate('/profile')} aria-label="Back to the app" data-hub-back className="pressable grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-2"><ArrowLeft size={18} /></button>
          <div className="min-w-0 truncate text-[14px] font-medium">Management &amp; Intelligence Hub</div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pt-1.5 pb-2 [scrollbar-width:none]" aria-label="Hub sections">
          {SECTIONS.map((s) => (
            <NavLink key={s.to} to={s.to} end={'end' in s} data-hub-nav={s.to} className={({ isActive }) => cx('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px]', isActive ? 'border-line-strong bg-surface-2 text-ink' : 'border-transparent text-ink-2')}>
              <s.icon size={14} />{s.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <main className="min-w-0 flex-1">
        {snap.sample && <div className="mx-auto w-full max-w-[1180px] px-4 pt-4 lg:px-8"><SampleNote /></div>}
        <Suspense fallback={null}>
          <Routes>
            <Route index element={<Overview />} />
            <Route path="week" element={<Week />} />
            <Route path="athletes" element={<Athletes />} />
            <Route path="athletes/:athleteId" element={<AthletePage />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="research" element={<Research />} />
            <Route path="research/:study" element={<ResearchProject />} />
            <Route path="research/:study/:responseId" element={<ResponsePage />} />
            <Route path="insights" element={<Insights />} />
            <Route path="campaigns" element={<Items kind="campaign" />} />
            <Route path="projects" element={<Items kind="project" />} />
            <Route path="experiments" element={<Items kind="experiment" />} />
            <Route path="item/:itemId" element={<ItemPage />} />
            <Route path="system" element={<System />} />
            <Route path="*" element={<Navigate to="/hub" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}
