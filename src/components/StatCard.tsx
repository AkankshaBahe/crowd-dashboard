import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export interface Delta {
  /** Percentage change; null when the baseline is zero/unknown. */
  pct: number | null
  label: string
  /** For metrics where "up" is not inherently good (occupancy, dwell), keep it neutral. */
  tone?: 'neutral' | 'directional'
}

interface Props {
  title: string
  icon: IconName
  value: ReactNode
  sub?: ReactNode
  delta?: Delta | null
  loading?: boolean
  error?: string | null
  badge?: ReactNode
}

export function pctChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null || previous === 0) return null
  return ((current - previous) / previous) * 100
}

export function StatCard({ title, icon, value, sub, delta, loading, error, badge }: Props) {
  return (
    <section className="card stat" aria-busy={loading}>
      <header className="stat-head">
        <span className="stat-icon">
          <Icon name={icon} size={18} />
        </span>
        <h3>{title}</h3>
        {badge}
      </header>
      {error ? (
        <p className="stat-error">{error}</p>
      ) : loading ? (
        <div className="skeleton skeleton-value" />
      ) : (
        <div className="stat-value">{value}</div>
      )}
      <footer className="stat-foot">
        {!loading && !error && delta && <DeltaChip {...delta} />}
        {!loading && !error && sub && <span className="muted">{sub}</span>}
      </footer>
    </section>
  )
}

function DeltaChip({ pct, label, tone = 'neutral' }: Delta) {
  if (pct == null) return <span className="delta delta-flat">— {label}</span>
  const up = pct > 0.05
  const down = pct < -0.05
  return (
    <span className={`delta ${tone === 'neutral' ? 'delta-flat' : up ? 'delta-up' : down ? 'delta-down' : 'delta-flat'}`}>
      {up && <Icon name="up" size={13} />}
      {down && <Icon name="down" size={13} />}
      {Math.abs(pct).toFixed(1)}% {label}
    </span>
  )
}
