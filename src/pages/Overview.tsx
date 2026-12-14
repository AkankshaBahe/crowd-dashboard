import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api/endpoints'
import type { DemographicsBucket, OccupancyBucket } from '../api/types'
import { ChartCard, LegendItem } from '../components/ChartCard'
import { Icon } from '../components/Icon'
import { pctChange, StatCard } from '../components/StatCard'
import { useDashboard } from '../live/DashboardContext'
import { useLive } from '../live/LiveContext'
import { dateIn, dayWindows, formatClock, formatDate, formatMinutes, parseLocal } from '../lib/time'
import { useAsync } from '../lib/useAsync'

// Validated categorical slots 1 & 2 (see README › Charts).
const C = {
  occupancy: '#257de0',
  male: '#257de0',
  female: '#f47230',
  grid: '#e7e7e7',
  axis: '#666666',
}

const hourLabel = (b: { local: string }) => parseLocal(b.local)?.time ?? ''
const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 })

export function Overview() {
  const { site, date, setDate } = useDashboard()
  const { occupancy: liveOcc, onAlert } = useLive()
  const siteId = site?.siteId ?? ''
  const tz = site?.timezone ?? 'UTC'
  const [refreshKey, setRefreshKey] = useState(0)

  // Freeze "now" per selection so requests aren't re-issued on every render.
  const win = useMemo(() => dayWindows(date, tz), [date, tz, refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const q = { siteId, ...win.current }
  const qPrev = { siteId, ...win.previous }
  const deps = [siteId, win]
  const ready = !!siteId

  const footfall = useAsync((s) => api.footfall(q, s), deps, ready)
  const footfallPrev = useAsync((s) => api.footfall(qPrev, s), deps, ready)
  const dwell = useAsync((s) => api.dwell(q, s), deps, ready)
  const dwellPrev = useAsync((s) => api.dwell(qPrev, s), deps, ready)
  const occ = useAsync((s) => api.occupancy(q, s), deps, ready)
  const demo = useAsync((s) => api.demographics(q, s), deps, ready)

  // Live entries since the page loaded (today only) keep footfall current without polling.
  const [liveEntries, setLiveEntries] = useState(0)
  useEffect(() => {
    setLiveEntries(0)
  }, [siteId, win])
  useEffect(
    () =>
      onAlert((a) => {
        if (win.isToday && a.siteId === siteId && a.action === 'entry') setLiveEntries((n) => n + 1)
      }),
    [onAlert, siteId, win],
  )

  const occBuckets = useMemo(
    () => (occ.data?.buckets ?? []).filter((b) => b.utc < win.current.toUtc),
    [occ.data, win],
  )
  const demoBuckets = useMemo(
    () => (demo.data?.buckets ?? []).filter((b) => b.utc < win.current.toUtc),
    [demo.data, win],
  )

  // ---- Live occupancy card ----
  const live = win.isToday ? liveOcc[siteId] : undefined
  const lastIdx = occBuckets.length - 1
  const lastBucket = occBuckets[lastIdx]
  const occValue = live ? live.total : lastBucket ? Math.round(lastBucket.avg) : null
  const occDelta = live
    ? { pct: pctChange(live.total, lastBucket?.avg), label: 'vs hourly avg' }
    : { pct: pctChange(lastBucket?.avg, occBuckets[lastIdx - 1]?.avg), label: 'vs previous hour' }
  const peak = occBuckets.reduce<OccupancyBucket | null>((p, b) => (!p || b.avg > p.avg ? b : p), null)

  // ---- Footfall / dwell ----
  const footfallValue = footfall.data ? footfall.data.footfall + liveEntries : null
  const prevLabel = win.isToday ? 'vs yesterday (same time)' : 'vs previous day'

  // ---- Demographics ----
  const totals = demoBuckets.reduce((t, b) => ({ male: t.male + b.male, female: t.female + b.female }), { male: 0, female: 0 })
  const demoTotal = totals.male + totals.female
  const pie = [
    { name: 'Male', value: totals.male, color: C.male },
    { name: 'Female', value: totals.female, color: C.female },
  ]
  const pctOf = (n: number) => (demoTotal ? `${Math.round((n / demoTotal) * 100)}%` : '—')

  const noActivity = !footfall.loading && footfall.data?.footfall === 0 && !liveEntries

  return (
    <div className="overview">
      <div className="page-head">
        <div>
          <p className="muted">
            {site ? `${site.name} · ${site.city}, ${site.country}` : 'Loading site…'} · {win.isToday ? 'Today' : formatDate(date)}
          </p>
        </div>
        <button className="btn btn-ghost" onClick={() => setRefreshKey((k) => k + 1)} disabled={!ready}>
          <Icon name="refresh" size={15} /> Refresh
        </button>
      </div>

      {ready && noActivity && <LatestDataHint siteId={siteId} tz={tz} date={date} onJump={setDate} />}

      <div className="stats">
        <StatCard
          title={win.isToday ? 'Live Occupancy' : 'Occupancy'}
          icon="users"
          loading={!live && occ.loading}
          error={!live ? occ.error : null}
          value={occValue == null ? '—' : fmt(occValue)}
          badge={live ? <span className="badge-live">LIVE</span> : null}
          delta={occValue == null ? null : occDelta}
          sub={
            live
              ? `Updated ${formatClock(live.ts, tz)}`
              : lastBucket
                ? `Hourly avg at ${hourLabel(lastBucket)}`
                : undefined
          }
        />
        <StatCard
          title={win.isToday ? "Today's Footfall" : 'Footfall'}
          icon="footprints"
          loading={footfall.loading}
          error={footfall.error}
          value={footfallValue == null ? '—' : fmt(footfallValue)}
          delta={{ pct: footfallPrev.loading ? null : pctChange(footfallValue, footfallPrev.data?.footfall), label: prevLabel, tone: 'directional' }}
          sub={footfallPrev.data ? `${fmt(footfallPrev.data.footfall)} previously` : undefined}
        />
        <StatCard
          title="Avg Dwell Time"
          icon="clock"
          loading={dwell.loading}
          error={dwell.error}
          value={dwell.data?.dwellRecords ? formatMinutes(dwell.data.avgDwellMinutes) : '—'}
          delta={{
            pct: dwell.data?.dwellRecords && dwellPrev.data?.dwellRecords ? pctChange(dwell.data.avgDwellMinutes, dwellPrev.data.avgDwellMinutes) : null,
            label: prevLabel,
          }}
          sub={dwell.data ? `${fmt(dwell.data.dwellRecords)} completed visits` : undefined}
        />
      </div>

      <ChartCard
        className="span-full"
        title="Overall Occupancy"
        subtitle={peak && peak.avg > 0 ? `Average people on site per hour · peak ${fmt(peak.avg)} at ${hourLabel(peak)}` : 'Average people on site per hour'}
        loading={occ.loading}
        error={occ.error}
        onRetry={occ.reload}
        empty={!occBuckets.some((b) => b.avg > 0)}
        chart={<OccupancyChart data={occBuckets} />}
        table={
          <table className="table compact">
            <thead>
              <tr>
                <th>Hour ({tz})</th>
                <th className="num">Avg occupancy</th>
              </tr>
            </thead>
            <tbody>
              {occBuckets.map((b) => (
                <tr key={b.utc}>
                  <td>{hourLabel(b)}</td>
                  <td className="num">{fmt(b.avg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      />

      <div className="demo-grid">
        <ChartCard
          title="Demographics"
          subtitle="Share of entries by gender"
          loading={demo.loading}
          error={demo.error}
          onRetry={demo.reload}
          empty={!demoTotal}
          legend={
            <>
              <LegendItem color={C.male} label={`Male ${pctOf(totals.male)}`} />
              <LegendItem color={C.female} label={`Female ${pctOf(totals.female)}`} />
            </>
          }
          chart={
            <div className="donut">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={1} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
                    {pie.map((p) => (
                      <Cell key={p.name} fill={p.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${fmt(Number(v))} (${pctOf(Number(v))})`, '']} separator="" />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>{fmt(demoTotal)}</strong>
                <span className="muted small">entries</span>
              </div>
            </div>
          }
          table={
            <table className="table compact">
              <thead>
                <tr>
                  <th>Gender</th>
                  <th className="num">Entries</th>
                  <th className="num">Share</th>
                </tr>
              </thead>
              <tbody>
                {pie.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="num">{fmt(p.value)}</td>
                    <td className="num">{pctOf(p.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
        <ChartCard
          title="Demographics over time"
          subtitle="Male vs female entries per hour"
          loading={demo.loading}
          error={demo.error}
          onRetry={demo.reload}
          empty={!demoTotal}
          legend={
            <>
              <LegendItem color={C.male} label="Male" />
              <LegendItem color={C.female} label="Female" />
            </>
          }
          chart={<DemographicsChart data={demoBuckets} />}
          table={
            <table className="table compact">
              <thead>
                <tr>
                  <th>Hour ({tz})</th>
                  <th className="num">Male</th>
                  <th className="num">Female</th>
                </tr>
              </thead>
              <tbody>
                {demoBuckets.map((b) => (
                  <tr key={b.utc}>
                    <td>{hourLabel(b)}</td>
                    <td className="num">{fmt(b.male)}</td>
                    <td className="num">{fmt(b.female)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
      </div>
    </div>
  )
}

const axisProps = {
  tick: { fill: C.axis, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: C.grid },
} as const

function OccupancyChart({ data }: { data: OccupancyBucket[] }) {
  const rows = data.map((b) => ({ hour: hourLabel(b), avg: Math.round(b.avg * 10) / 10 }))
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="occFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.occupancy} stopOpacity={0.28} />
            <stop offset="100%" stopColor={C.occupancy} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="hour" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
        <YAxis {...axisProps} axisLine={false} allowDecimals={false} width={48} />
        <Tooltip
          cursor={{ stroke: C.axis, strokeDasharray: '3 3' }}
          formatter={(v) => [fmt(Number(v)), 'Avg occupancy']}
          labelFormatter={(l) => `${l}`}
        />
        <Area type="monotone" dataKey="avg" stroke={C.occupancy} strokeWidth={2} fill="url(#occFill)" activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

function DemographicsChart({ data }: { data: DemographicsBucket[] }) {
  const rows = data.map((b) => ({ hour: hourLabel(b), male: b.male, female: b.female }))
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="hour" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
        <YAxis {...axisProps} axisLine={false} allowDecimals={false} width={48} />
        <Tooltip cursor={{ stroke: C.axis, strokeDasharray: '3 3' }} />
        <Line type="monotone" dataKey="male" name="Male" stroke={C.male} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
        <Line type="monotone" dataKey="female" name="Female" stroke={C.female} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/** When the selected day is empty, find the most recent day that has activity. */
function LatestDataHint({ siteId, tz, date, onJump }: { siteId: string; tz: string; date: string; onJump: (d: string) => void }) {
  const latest = useAsync(
    async (signal) => {
      const toUtc = Date.now()
      const res = await api.entryExit({ siteId, fromUtc: toUtc - 120 * 86_400_000, toUtc, pageSize: 1, pageNumber: 1 }, signal)
      const r = res.records[0]
      return r ? dateIn(tz, r.entryUtc) : null
    },
    [siteId, tz],
  )
  const target = latest.data
  return (
    <div className="banner banner-info" role="status">
      <Icon name="alert" size={16} />
      <span>
        No visitor activity recorded on {formatDate(date)}.
        {latest.loading && ' Looking for the most recent day with data…'}
        {target && target !== date && ` Most recent activity: ${formatDate(target)}.`}
      </span>
      {target && target !== date && (
        <button className="btn btn-primary small" onClick={() => onJump(target)}>
          View {formatDate(target)}
        </button>
      )}
    </div>
  )
}
