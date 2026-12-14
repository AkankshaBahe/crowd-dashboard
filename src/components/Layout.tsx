import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useDashboard } from '../live/DashboardContext'
import { useLive } from '../live/LiveContext'
import { AlertsBell, AlertToasts } from './AlertsPanel'
import { Icon } from './Icon'

const NAV = [
  { to: '/overview', label: 'Overview', icon: 'grid' as const },
  { to: '/entries', label: 'Crowd Entries', icon: 'list' as const },
]

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className={`logo ${light ? 'logo-light' : ''}`}>
      <img src="/favicon.svg" alt="" width={32} height={32} />
      <span>
        Crowd<strong>Sense</strong>
      </span>
    </div>
  )
}

export function Layout() {
  const { user, logout } = useAuth()
  const { status } = useLive()
  const { sites, site, setSiteId, date, setDate, today, sitesError, reloadSites } = useDashboard()
  const [navOpen, setNavOpen] = useState(false)
  const { pathname } = useLocation()
  const title = NAV.find((n) => pathname.startsWith(n.to))?.label ?? 'Dashboard'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={`shell ${navOpen ? 'nav-open' : ''}`}>
      <aside className="sidebar" aria-label="Primary">
        <Logo light />
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setNavOpen(false)}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="user">
            <span className="avatar">{(user?.name ?? '?').slice(0, 1).toUpperCase()}</span>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button className="btn btn-sidebar" onClick={logout}>
            <Icon name="logout" size={16} /> Log out
          </button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setNavOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}>
            <Icon name="menu" size={20} />
          </button>
          <h1>{title}</h1>
          <div className="topbar-controls">
            <label className="field-inline">
              <Icon name="pin" size={16} />
              <span className="sr-only">Site</span>
              <select value={site?.siteId ?? ''} onChange={(e) => setSiteId(e.target.value)} disabled={!sites.length}>
                {!sites.length && <option>{sitesError ? 'Failed to load sites' : 'Loading sites…'}</option>}
                {sites.map((s) => (
                  <option key={s.siteId} value={s.siteId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-inline">
              <span className="sr-only">Date</span>
              <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </label>
            <span className={`live-pill live-${status}`} title={`Live feed ${status}`}>
              <span className="live-dot" /> {status === 'connected' ? 'Live' : status === 'connecting' ? 'Connecting' : 'Offline'}
            </span>
            <AlertsBell />
          </div>
        </header>
        {sitesError && (
          <div className="banner banner-error">
            Couldn't load sites: {sitesError}
            <button className="btn btn-ghost small" onClick={reloadSites}>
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
      <AlertToasts />
    </div>
  )
}
