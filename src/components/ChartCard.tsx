import { useState, type ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  subtitle?: string
  loading?: boolean
  error?: string | null
  empty?: boolean
  onRetry?: () => void
  legend?: ReactNode
  chart: ReactNode
  /** Accessible data-table alternative to the chart. */
  table?: ReactNode
  className?: string
}

export function ChartCard({ title, subtitle, loading, error, empty, onRetry, legend, chart, table, className }: Props) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  return (
    <section className={`card chart-card ${className ?? ''}`}>
      <header className="chart-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        {table && !loading && !error && !empty && (
          <div className="seg" role="tablist" aria-label={`${title} view`}>
            <button role="tab" aria-selected={view === 'chart'} onClick={() => setView('chart')} title="Chart view">
              <Icon name="chart" size={15} />
            </button>
            <button role="tab" aria-selected={view === 'table'} onClick={() => setView('table')} title="Table view">
              <Icon name="table" size={15} />
            </button>
          </div>
        )}
      </header>
      {legend && !loading && !error && !empty && view === 'chart' && <div className="legend">{legend}</div>}
      <div className="chart-body">
        {loading ? (
          <div className="skeleton skeleton-chart" />
        ) : error ? (
          <div className="state">
            <p>{error}</p>
            {onRetry && (
              <button className="btn btn-ghost" onClick={onRetry}>
                <Icon name="refresh" size={15} /> Retry
              </button>
            )}
          </div>
        ) : empty ? (
          <div className="state">
            <p className="muted">No data for this period.</p>
          </div>
        ) : view === 'table' ? (
          <div className="table-scroll">{table}</div>
        ) : (
          chart
        )}
      </div>
    </section>
  )
}

export function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="legend-item">
      <span className="legend-swatch" style={{ background: color }} />
      {label}
    </span>
  )
}
