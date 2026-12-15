import type { ReactNode } from 'react'
import { Icon } from './Icon'

export interface Delta {
  /** Percentage change; null when the baseline is zero/unknown. */
  pct: number | null
  /** e.g. "yesterday" -> "10% More than yesterday" */
  against: string
}

export function pctChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null || previous === 0) return null
  return ((current - previous) / previous) * 100
}

interface KpiProps {
  title: string
  value: ReactNode
  delta?: Delta | null
  note?: ReactNode
  loading?: boolean
  error?: string | null
  badge?: ReactNode
}

/** A single KPI, styled as in the design: label, big value, trend line. */
export function Kpi({ title, value, delta, note, loading, error, badge }: KpiProps) {
  return (
    <div className="kpi" aria-busy={loading}>
      <div className="kpi-title">
        {title}
        {badge}
      </div>
      {error ? (
        <p className="kpi-error">{error}</p>
      ) : loading ? (
        <>
          <span className="skeleton skeleton-value" />
          <span className="skeleton skeleton-line" />
        </>
      ) : (
        <>
          <div className="kpi-value">{value}</div>
          <div className="kpi-foot">
            {delta && <Trend {...delta} />}
            {note && <span className="kpi-note">{note}</span>}
          </div>
        </>
      )}
    </div>
  )
}

function Trend({ pct, against }: Delta) {
  if (pct == null) return <span className="trend trend-flat">No comparison with {against}</span>
  // Anything that would be displayed as "0%" counts as unchanged.
  const up = pct >= 0.5
  const down = pct <= -0.5
  if (!up && !down) return <span className="trend trend-flat">Same as {against}</span>
  return (
    <span className={`trend ${up ? 'trend-up' : 'trend-down'}`}>
      <Icon name={up ? 'trendUp' : 'trendDown'} size={16} />
      <span>
        {Math.abs(pct).toFixed(0)}% {up ? 'More' : 'Less'} than {against}
      </span>
    </span>
  )
}
