import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/endpoints'
import { Icon } from '../components/Icon'
import { SeverityBadge } from '../components/SeverityBadge'
import { useDashboard } from '../live/DashboardContext'
import { dayWindows, formatDate, formatLocalDateTime, formatMinutes } from '../lib/time'
import { useAsync } from '../lib/useAsync'

const PAGE_SIZES = [10, 25, 50, 100]

function initials(name: string) {
  return name
    .replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function Entries() {
  const { site, date } = useDashboard()
  const siteId = site?.siteId ?? ''
  const tz = site?.timezone ?? 'UTC'
  const [pageSize, setPageSize] = useState(25)
  const [page, setPage] = useState(1)
  const win = useMemo(() => dayWindows(date, tz), [date, tz])

  useEffect(() => {
    setPage(1)
  }, [siteId, date, pageSize])

  const res = useAsync(
    (signal) => api.entryExit({ siteId, ...win.current, pageSize, pageNumber: page }, signal),
    [siteId, win, pageSize, page],
    !!siteId,
  )
  const data = res.data
  const totalPages = Math.max(data?.totalPages ?? 1, 1)
  const total = data?.totalRecords ?? 0
  const start = total ? (page - 1) * pageSize + 1 : 0
  const end = Math.min(page * pageSize, total)

  return (
    <div className="entries">
      <div className="page-head">
        <p className="muted">
          {site?.name ?? 'Loading site…'} · {win.isToday ? 'Today' : formatDate(date)} · entry/exit sessions, newest first
        </p>
      </div>

      <section className="card table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Visitor</th>
                <th>Gender</th>
                <th>Zone</th>
                <th>Entry</th>
                <th>Exit</th>
                <th className="num">Dwell time</th>
              </tr>
            </thead>
            <tbody aria-busy={res.loading}>
              {res.loading &&
                Array.from({ length: Math.min(pageSize, 10) }, (_, i) => (
                  <tr key={i} className="row-skeleton">
                    {Array.from({ length: 6 }, (__, j) => (
                      <td key={j}>
                        <span className="skeleton skeleton-line" />
                      </td>
                    ))}
                  </tr>
                ))}
              {!res.loading && res.error && (
                <tr>
                  <td colSpan={6} className="state">
                    <p>{res.error}</p>
                    <button className="btn btn-ghost" onClick={res.reload}>
                      <Icon name="refresh" size={15} /> Retry
                    </button>
                  </td>
                </tr>
              )}
              {!res.loading && !res.error && data?.records.length === 0 && (
                <tr>
                  <td colSpan={6} className="state muted">
                    No entries recorded for {formatDate(date)}. Pick another date above.
                  </td>
                </tr>
              )}
              {!res.loading &&
                !res.error &&
                data?.records.map((r) => (
                  <tr key={`${r.personId}-${r.entryUtc}`}>
                    <td>
                      <div className="person">
                        <span className={`avatar avatar-${r.gender ?? 'x'}`} aria-hidden="true">
                          {initials(r.personName)}
                        </span>
                        <span>{r.personName}</span>
                      </div>
                    </td>
                    <td className="cap">{r.gender ?? '—'}</td>
                    <td>
                      <div className="zone">
                        <span>{r.zoneName.replace(site?.name ?? '', '').trim() || r.zoneName}</span>
                        <SeverityBadge level={r.severity} />
                      </div>
                    </td>
                    <td className="nowrap">{formatLocalDateTime(r.entryLocal)}</td>
                    <td className="nowrap">
                      {r.exitLocal ? formatLocalDateTime(r.exitLocal) : <span className="pill-inside">Still inside</span>}
                    </td>
                    <td className="num nowrap">{r.dwellMinutes == null ? '—' : formatMinutes(r.dwellMinutes)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <footer className="pager">
          <span className="muted small">
            {total ? `Showing ${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()}` : res.loading ? 'Loading…' : '0 records'}
          </span>
          <label className="field-inline small">
            Rows
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {PAGE_SIZES.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} disabled={res.loading} />
        </footer>
      </section>
    </div>
  )
}

function Pagination({ page, totalPages, onChange, disabled }: { page: number; totalPages: number; onChange: (p: number) => void; disabled?: boolean }) {
  const pages = useMemo(() => {
    const set = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages))
    const sorted = [...set].sort((a, b) => a - b)
    const out: (number | '…')[] = []
    sorted.forEach((p, i) => {
      if (i && p - sorted[i - 1] > 1) out.push('…')
      out.push(p)
    })
    return out
  }, [page, totalPages])

  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="icon-btn" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1} aria-label="Previous page">
        <Icon name="chevLeft" size={16} />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="ellipsis">
            …
          </span>
        ) : (
          <button key={p} className={p === page ? 'active' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)} disabled={disabled}>
            {p.toLocaleString()}
          </button>
        ),
      )}
      <button className="icon-btn" onClick={() => onChange(page + 1)} disabled={disabled || page >= totalPages} aria-label="Next page">
        <Icon name="chevRight" size={16} />
      </button>
    </nav>
  )
}
