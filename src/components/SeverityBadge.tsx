import { Icon } from './Icon'

const LABEL: Record<string, string> = { high: 'High', medium: 'Medium', low: 'Low' }

export function SeverityBadge({ level }: { level: string }) {
  const key = LABEL[level] ? level : 'low'
  return (
    <span className={`sev sev-${key}`}>
      {key === 'high' ? <Icon name="alert" size={12} /> : <span className="sev-dot" aria-hidden="true" />}
      {LABEL[key] ?? level}
    </span>
  )
}
