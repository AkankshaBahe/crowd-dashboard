import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../auth/AuthContext'
import { API_BASE_URL } from '../lib/config'

export type Severity = 'high' | 'medium' | 'low' | string

export interface LiveAlert {
  id: string
  action: 'entry' | 'exit' | string
  siteId?: string
  siteName?: string
  zoneId?: string
  zoneName?: string
  severity: Severity
  personName?: string
  ts: number
}

export interface LiveOccupancy {
  /** Site total, when the event provides one, otherwise the sum of known zones. */
  total: number
  zones: Record<string, { name?: string; count: number }>
  ts: number
}

export type ConnectionState = 'connecting' | 'connected' | 'disconnected'

interface LiveValue {
  status: ConnectionState
  alerts: LiveAlert[]
  unread: number
  markAllRead: () => void
  clearAlerts: () => void
  occupancy: Record<string, LiveOccupancy>
  /** Subscribe to every incoming alert (used for transient toasts and counters). */
  onAlert: (fn: (a: LiveAlert) => void) => () => void
}

const LiveContext = createContext<LiveValue | null>(null)
const MAX_ALERTS = 100

type Raw = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function toTs(v: unknown): number {
  if (typeof v === 'number') return v < 1e12 ? v * 1000 : v
  if (typeof v === 'string') {
    const t = Date.parse(v)
    if (!Number.isNaN(t)) return t
  }
  return Date.now()
}

let seq = 0
function normalizeAlert(d: Raw): LiveAlert {
  const action = str(d.action) ?? str(d.type) ?? str(d.event) ?? str(d.direction) ?? 'movement'
  return {
    id: `${Date.now()}-${seq++}`,
    action: action.toLowerCase(),
    siteId: str(d.siteId),
    siteName: str(d.siteName) ?? str(d.site),
    zoneId: str(d.zoneId),
    zoneName: str(d.zoneName) ?? str(d.zone),
    severity: (str(d.severity) ?? str(d.securityLevel) ?? 'low').toLowerCase(),
    personName: str(d.personName) ?? str(d.name),
    ts: toTs(d.ts ?? d.timestamp ?? d.utc ?? d.time ?? d.eventUtc),
  }
}

function readCount(d: Raw): number | undefined {
  for (const k of ['occupancy', 'liveOccupancy', 'count', 'current', 'currentOccupancy', 'total', 'value', 'people']) {
    const n = num(d[k])
    if (n !== undefined) return n
  }
  return undefined
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [status, setStatus] = useState<ConnectionState>('disconnected')
  const [alerts, setAlerts] = useState<LiveAlert[]>([])
  const [unread, setUnread] = useState(0)
  const [occupancy, setOccupancy] = useState<Record<string, LiveOccupancy>>({})
  const listeners = useRef(new Set<(a: LiveAlert) => void>())

  useEffect(() => {
    if (!token) return
    setStatus('connecting')
    const socket: Socket = io(API_BASE_URL, {
      transports: ['websocket'],
      auth: { token },
      reconnectionDelayMax: 10_000,
    })

    socket.on('connect', () => setStatus('connected'))
    socket.on('disconnect', () => setStatus('disconnected'))
    socket.on('connect_error', () => setStatus('disconnected'))

    socket.on('alert', (data: Raw) => {
      if (!data || typeof data !== 'object') return
      const a = normalizeAlert(data)
      setAlerts((prev) => [a, ...prev].slice(0, MAX_ALERTS))
      setUnread((n) => n + 1)
      listeners.current.forEach((fn) => fn(a))
    })

    socket.on('live_occupancy', (data: Raw) => {
      if (!data || typeof data !== 'object') return
      const siteId = str(data.siteId)
      const count = readCount(data)
      if (!siteId || count === undefined) return
      const zoneId = str(data.zoneId) ?? str(data.floorId)
      setOccupancy((prev) => {
        const cur = prev[siteId] ?? { total: 0, zones: {}, ts: 0 }
        const zones = zoneId
          ? { ...cur.zones, [zoneId]: { name: str(data.zoneName) ?? str(data.floorName), count } }
          : cur.zones
        const siteTotal = num(data.siteOccupancy) ?? num(data.siteTotal)
        const total = !zoneId
          ? count
          : (siteTotal ?? Object.values(zones).reduce((s, z) => s + z.count, 0))
        return { ...prev, [siteId]: { total, zones, ts: toTs(data.ts ?? data.timestamp) } }
      })
    })

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
      setStatus('disconnected')
    }
  }, [token])

  // Reset live state on logout.
  useEffect(() => {
    if (!token) {
      setAlerts([])
      setUnread(0)
      setOccupancy({})
    }
  }, [token])

  const onAlert = useCallback((fn: (a: LiveAlert) => void) => {
    listeners.current.add(fn)
    return () => {
      listeners.current.delete(fn)
    }
  }, [])

  const value = useMemo<LiveValue>(
    () => ({
      status,
      alerts,
      unread,
      occupancy,
      onAlert,
      markAllRead: () => setUnread(0),
      clearAlerts: () => {
        setAlerts([])
        setUnread(0)
      },
    }),
    [status, alerts, unread, occupancy, onAlert],
  )

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLive(): LiveValue {
  const ctx = useContext(LiveContext)
  if (!ctx) throw new Error('useLive must be used inside <LiveProvider>')
  return ctx
}
