/** App wordmark. */
export function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="logo">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="#fff" />
        <path d="M11 22.5V10a5 5 0 0 1 10 0c0 3.2-2.6 5.4-6 5.4" fill="none" stroke="#1f3d3c" strokeWidth="3" strokeLinecap="round" />
        <circle cx="21.5" cy="21.5" r="2.2" fill="#3a9b92" />
      </svg>
      {!compact && <span>crowdsense</span>}
    </div>
  )
}

/** Decorative network-line pattern used on the sidebar and login card. */
export function MeshPattern({ className }: { className?: string }) {
  const pts: [number, number][] = [
    [10, 40], [90, 10], [180, 70], [260, 20], [40, 160], [140, 190], [230, 150],
    [20, 300], [110, 260], [200, 320], [270, 250], [60, 420], [160, 400], [250, 460],
    [10, 560], [120, 520], [220, 590], [80, 680], [190, 720], [260, 650], [30, 800], [150, 840], [240, 790],
  ]
  const lines: [number, number][] = []
  pts.forEach((p, i) => {
    pts.forEach((q, j) => {
      if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 150) lines.push([i, j])
    })
  })
  return (
    <svg className={className} viewBox="0 0 280 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {lines.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} />
      ))}
    </svg>
  )
}
