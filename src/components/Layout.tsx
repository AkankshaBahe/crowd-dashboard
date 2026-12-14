import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useDashboard } from '../live/DashboardContext'
import { useLive } from '../live/LiveContext'
import { formatDate } from '../lib/time'
import { AlertsDrawer, AlertToasts } from './AlertsPanel'
import { Logo, MeshPattern } from './Brand'
import { Icon } from './Icon'

const NAV = [
  { to: '/overview', label: 'Overview', icon: 'home' as const },
  { to: '/entries', label: 'Crowd Entries', icon: 'entries' as const },
]

export function Layout() {
  const { user, logout } = useAuth()
  const { status, unread } = useLive()
  const { sites, site, setSiteId, sitesError, reloadSites } = useDashboard()
  const [navOpen, setNavOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={`shell ${navOpen ? 'nav-open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar" aria-label="Primary">
        <MeshPattern className="mesh" />
        <div className="sidebar-top">
          <Logo compact={collapsed} />
          <button
            className="icon-btn sidebar-toggle"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => (window.innerWidth <= 900 ? setNavOpen(false) : setCollapsed((c) => !c))}
          >
            <Icon name="menu" size={18} />
          </button>
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setNavOpen(false)} title={n.label}>
              <Icon name={n.icon} size={20} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="logout" onClick={logout} title="Logout">
          <Icon name="power" size={18} />
          <span>Logout</span>
        </button>
      </aside>
      <div className="scrim" onClick={() => setNavOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}>
            <Icon name="menu" size={20} />
          </button>
          <span className="product">Crowd Solutions</span>
          <span className="divider" aria-hidden="true" />
          <label className="site-select">
            <Icon name="pin" size={15} />
            <span className="sr-only">Site</span>
            <select value={site?.siteId ?? ''} onChange={(e) => setSiteId(e.target.value)} disabled={!sites.length}>
              {!sites.length && <option>{sitesError ? 'Failed to load sites' : 'Loading sites…'}</option>}
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.name}
                </option>
              ))}
            </select>
            <Icon name="chevDown" size={15} />
          </label>

          <div className="topbar-right">
            <span className={`conn conn-${status}`} title={`Live feed: ${status}`}>
              <span className="conn-dot" />
              <span className="conn-text">{status === 'connected' ? 'Live' : status === 'connecting' ? 'Connecting' : 'Offline'}</span>
            </span>
            <button
              className="icon-btn bell"
              aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}
              onClick={() => setAlertsOpen(true)}
            >
              <Icon name="bell" size={20} />
              {unread > 0 && <span className="bell-dot" />}
            </button>
            <span className="user-avatar" title={`${user?.name ?? ''} · ${user?.email ?? ''}`}>
              {(user?.name ?? '?').slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        {sitesError && (
          <div className="banner banner-error">
            <span>Couldn't load sites: {sitesError}</span>
            <button className="btn btn-outline small" onClick={reloadSites}>
              Retry
            </button>
          </div>
        )}
        <main className="content">
          <Suspense fallback={<div className="skeleton skeleton-chart" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <AlertsDrawer open={alertsOpen} onClose={() => setAlertsOpen(false)} />
      <AlertToasts />
    </div>
  )
}

/** Page title row with the date picker shown as a "Today" button, as in the design. */
export function PageHeader({ title }: { title: string }) {
  const { date, setDate, today } = useDashboard()
  const ref = useRef<HTMLInputElement>(null)
  const open = () => {
    const el = ref.current
    if (!el) return
    if (typeof el.showPicker === 'function') el.showPicker()
    else el.focus()
  }
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <div className="date-btn">
        <button className="btn btn-outline" onClick={open} aria-label="Choose date">
          <Icon name="calendar" size={16} />
          {date === today ? 'Today' : formatDate(date)}
        </button>
        <input
          ref={ref}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={date}
          max={today}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </div>
    </div>
  )
}
