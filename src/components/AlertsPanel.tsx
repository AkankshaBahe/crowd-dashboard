import { useEffect, useState } from 'react'
import { useDashboard } from '../live/DashboardContext'
import { useLive } from '../live/LiveContext'
import { Icon } from './Icon'
import { SeverityBadge } from './SeverityBadge'

function stamp(ts: number) {
  const d = new Date(ts)
  return {
    date: d.toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }).replace(',', ''),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  }
}

const verb = (a: string) => (a === 'exit' ? 'Exited' : a === 'entry' ? 'Entered' : a.charAt(0).toUpperCase() + a.slice(1))

export function AlertsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { alerts, markAllRead, clearAlerts, status } = useLive()
  const { site, sites } = useDashboard()
  const [scope, setScope] = useState<'site' | 'all'>('site')

  useEffect(() => {
    if (!open) return
    markAllRead()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, alerts.length, markAllRead, onClose])

  const shown = scope === 'site' && site ? alerts.filter((a) => !a.siteId || a.siteId === site.siteId) : alerts
  const siteName = (id?: string) => sites.find((s) => s.siteId === id)?.name

  return (
    <>
      <div className={`drawer-scrim ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`drawer ${open ? 'open' : ''}`} role="dialog" aria-label="Alerts" aria-hidden={!open}>
        <header className="drawer-head">
          <h2>Alerts</h2>
          <button className="icon-btn" aria-label="Close alerts" onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="drawer-tools">
          <div className="seg">
            <button aria-pressed={scope === 'site'} onClick={() => setScope('site')}>
              This site
            </button>
            <button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
              All sites
            </button>
          </div>
          {alerts.length > 0 && (
            <button className="link-btn" onClick={clearAlerts}>
              Clear all
            </button>
          )}
        </div>
        <ul className="alert-list">
          {shown.length === 0 && (
            <li className="alerts-empty">
              <Icon name="bell" size={28} />
              <p>
                {status === 'connected'
                  ? 'No alerts yet. Entry and exit events will appear here in real time.'
                  : 'Live feed is offline. Alerts will appear once reconnected.'}
              </p>
            </li>
          )}
          {shown.map((a, i) => {
            const s = stamp(a.ts)
            return (
              <li key={a.id} className={`alert-card ${i === 0 ? 'latest' : ''}`}>
                <div className="alert-time">
                  {s.date} <strong>{s.time}</strong>
                </div>
                <div className="alert-title">
                  {a.personName ?? 'Visitor'} {verb(a.action)}
                </div>
                <div className="alert-foot">
                  <span className="alert-zone">
                    <Icon name="pin" size={13} />
                    {a.zoneName ?? 'Zone'}
                    {scope === 'all' && siteName(a.siteId) ? ` · ${siteName(a.siteId)}` : ''}
                  </span>
                  <SeverityBadge level={a.severity} />
                </div>
              </li>
            )
          })}
        </ul>
      </aside>
    </>
  )
}

/** Short-lived toasts for high-severity movements at the selected site. */
export function AlertToasts() {
  const { onAlert } = useLive()
  const { site } = useDashboard()
  const [toasts, setToasts] = useState<{ id: string; text: string; zone?: string }[]>([])
  const siteId = site?.siteId

  useEffect(
    () =>
      onAlert((a) => {
        if (a.severity !== 'high' || (a.siteId && a.siteId !== siteId)) return
        const t = { id: a.id, text: `${a.personName ?? 'Visitor'} ${verb(a.action).toLowerCase()}`, zone: a.zoneName }
        setToasts((x) => [t, ...x].slice(0, 3))
        window.setTimeout(() => setToasts((x) => x.filter((y) => y.id !== t.id)), 5000)
      }),
    [onAlert, siteId],
  )

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast" role="status">
          <Icon name="alert" size={18} />
          <div>
            <strong>{t.text}</strong>
            <div className="small">{t.zone ?? 'High-security zone'}</div>
          </div>
          <span className="sev sev-high">High</span>
        </div>
      ))}
    </div>
  )
}
