import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  loading?: boolean
  error?: string | null
  empty?: boolean
  onRetry?: () => void
  legend?: ReactNode
  children: ReactNode
  className?: string
  height?: number
}

export function ChartCard({ title, loading, error, empty, onRetry, legend, children, className, height = 260 }: Props) {
  return (
    <section className={`card chart-card ${className ?? ''}`}>
      <header className="chart-head">
        <h3>{title}</h3>
        {legend && !loading && !error && !empty && <div className="legend">{legend}</div>}
      </header>
      <div className="chart-body" style={{ minHeight: height }}>
        {loading ? (
          <div className="skeleton" style={{ height }} />
        ) : error ? (
          <div className="state" style={{ height }}>
            <p>{error}</p>
            {onRetry && (
              <button className="btn btn-outline small" onClick={onRetry}>
                <Icon name="refresh" size={14} /> Retry
              </button>
            )}
          </div>
        ) : empty ? (
          <div className="state" style={{ height }}>
            <p>No data for this period.</p>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}

export function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="legend-item">
      <span className="legend-dot" style={{ background: color }} />
      {label}
    </span>
  )
}
