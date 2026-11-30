import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ChevronDownIcon, EnvelopeIcon, FileTextIcon, GridIcon, PersonIcon } from './icons'
import { FeedbackHost } from './FeedbackHost'
import { PageHeaderSlotContext } from './pageHeaderContext'

const navItems: Array<{ to: string; label: string; icon: ReactNode }> = [
  { to: '/profiles', label: 'Profiles', icon: <PersonIcon /> },
  { to: '/resumes', label: 'Resumes', icon: <FileTextIcon /> },
  { to: '/cover-letters', label: 'Cover Letters', icon: <EnvelopeIcon /> },
  { to: '/templates', label: 'Templates', icon: <GridIcon /> },
]

const COLLAPSE_KEY = 'cv-studio.sidebar-collapsed'

export function AppLayout() {
  const [isCollapsed, setIsCollapsed] = useState(
    () => window.localStorage.getItem(COLLAPSE_KEY) === '1',
  )
  // Callback ref: pages render their headings into this element.
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    window.localStorage.setItem(COLLAPSE_KEY, isCollapsed ? '1' : '0')
  }, [isCollapsed])

  return (
    <div className={`builder-shell${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
      <aside className="builder-sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo" aria-hidden="true">
            CV
          </span>
          <div className="sidebar-brand-text">
            <p className="sidebar-title">CV Studio</p>
            <p className="sidebar-copy">Resumes &amp; cover letters</p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' sidebar-link-active' : ''}`
              }
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <p className="sidebar-footnote">
          Build a profile once, pick what each CV shows, export a clean PDF.
        </p>
      </aside>

      {/* Round toggle sitting on the line between the sidebar and the page. */}
      <button
        type="button"
        className="sidebar-toggle"
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!isCollapsed}
        title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        onClick={() => setIsCollapsed((current) => !current)}
      >
        <ChevronDownIcon className="sidebar-toggle-icon" />
      </button>

      <div className="builder-main">
        <header className="app-header">
          <div className="app-header-slot" ref={setHeaderSlot} />
        </header>

        <div className="builder-content">
          <PageHeaderSlotContext.Provider value={headerSlot}>
            <Outlet />
          </PageHeaderSlotContext.Provider>
        </div>
      </div>

      <FeedbackHost />
    </div>
  )
}
