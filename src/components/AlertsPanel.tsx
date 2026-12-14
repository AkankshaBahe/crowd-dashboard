import { useEffect, useRef, useState } from 'react'
import { useDashboard } from '../live/DashboardContext'
import { useLive, type LiveAlert } from '../live/LiveContext'
import { formatClock } from '../lib/time'
import { Icon } from './Icon'
import { SeverityBadge } from './SeverityBadge'

export function AlertsBell() {
  const { alerts, unread, markAllRead, clearAlerts, status } = useLive()
  const { sites, site } = useDashboard()
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<'site' | 'all'>('site')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    markAllRead()
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open, alerts.length, markAllRead])

  const siteName = (a: LiveAlert) => a.siteName ?? sites.find((s) => s.siteId === a.siteId)?.name
  const shown = scope === 'site' && site ? alerts.filter((a) => !a.siteId || a.siteId === site.siteId) : alerts

  return (
    <div className="bell-wrap" ref={ref}>
      <button
        className="icon-btn"
        aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="bell-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="alerts-panel" role="dialog" aria-label="Live alerts">
          <header>
            <strong>Live alerts</strong>
            <div className="seg seg-text">
              <button aria-pressed={scope === 'site'} onClick={() => setScope('site')}>
                This site
              </button>
              <button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
                All sites
              </button>
            </div>
          </header>
          <ul>
            {shown.length === 0 && (
              <li className="alerts-empty">
                {status === 'connected'
                  ? 'Listening for entry/exit alerts… nothing yet.'
                  : 'Live feed is offline. Alerts will appear once reconnected.'}
              </li>
            )}
            {shown.map((a) => (
              <li key={a.id} className={`alert-row alert-${a.severity}`}>
                <span className={`alert-action ${a.action === 'exit' ? 'is-exit' : 'is-entry'}`}>
                  <Icon name={a.action === 'exit' ? 'logoutArrow' : 'login'} size={15} />
                </span>
                <div className="alert-text">
                  <div>
                    <strong>{a.personName ?? 'Visitor'}</strong> {a.action === 'exit' ? 'exited' : a.action === 'entry' ? 'entered' : a.action}{' '}
                    {a.zoneName ?? 'a zone'}
                  </div>
                  <div className="muted small">
                    {scope === 'all' && siteName(a) ? `${siteName(a)} · ` : ''}
                    {formatClock(a.ts)}
                  </div>
                </div>
                <SeverityBadge level={a.severity} />
              </li>
            ))}
          </ul>
          {alerts.length > 0 && (
            <footer>
              <button className="btn btn-ghost small" onClick={clearAlerts}>
                Clear all
              </button>
            </footer>
          )}
        </div>
      )}
    </div>
  )
}

interface Toast extends LiveAlert {
  siteLabel?: string
}

/** Transient toasts for high-severity movements at the selected site. */
export function AlertToasts() {
  const { onAlert } = useLive()
  const { site } = useDashboard()
  const [toasts, setToasts] = useState<Toast[]>([])
  const siteId = site?.siteId

  useEffect(
    () =>
      onAlert((a) => {
        if (a.severity !== 'high' || (a.siteId && a.siteId !== siteId)) return
        setToasts((t) => [a, ...t].slice(0, 3))
        window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== a.id)), 5000)
      }),
    [onAlert, siteId],
  )

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast" role="status">
          <Icon name="alert" size={18} />
          <div>
            <strong>High-security zone {t.action}</strong>
            <div className="small">
              {t.personName ? `${t.personName} · ` : ''}
              {t.zoneName ?? 'Zone'} · {formatClock(t.ts)}
            </div>
          </div>
          <button className="icon-btn" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
