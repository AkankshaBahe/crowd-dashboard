const LABEL: Record<string, string> = { high: 'High', medium: 'Medium', low: 'Low' }

export function SeverityBadge({ level }: { level: string }) {
  const key = LABEL[level] ? level : 'low'
  return <span className={`sev sev-${key}`}>{LABEL[key]}</span>
}
