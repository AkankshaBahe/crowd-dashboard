/**
 * All analytics are bucketed in UTC epoch-millis, but a "day" for a venue is
 * the venue's own calendar day. These helpers convert a site-local date
 * (YYYY-MM-DD) into the UTC window the backend expects.
 */

/** Offset (ms) of `tz` from UTC at instant `utcMs`. */
function tzOffsetMs(tz: string, utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(utcMs / 1000) * 1000
}

/** UTC epoch-millis of local midnight of `date` (YYYY-MM-DD) in `tz`. */
export function startOfDayUtc(date: string, tz: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d)
  let result = guess - tzOffsetMs(tz, guess)
  result = guess - tzOffsetMs(tz, result) // second pass handles DST edges
  return result
}

/** Today's date (YYYY-MM-DD) in `tz`. */
export function todayIn(tz: string, now = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(now))
}

export function dateIn(tz: string, utcMs: number): string {
  return todayIn(tz, utcMs)
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

export interface Window {
  fromUtc: number
  toUtc: number
}

/**
 * Window for a selected day, plus the comparable window on the previous day.
 * If the day is today, both windows stop at the current time-of-day so that
 * "today so far" is compared with "yesterday up to the same time".
 */
export function dayWindows(date: string, tz: string, now = Date.now()) {
  const fromUtc = startOfDayUtc(date, tz)
  const endOfDay = startOfDayUtc(addDays(date, 1), tz)
  const toUtc = Math.min(endOfDay, now)
  const prevFrom = startOfDayUtc(addDays(date, -1), tz)
  return {
    current: { fromUtc, toUtc } as Window,
    previous: { fromUtc: prevFrom, toUtc: prevFrom + (toUtc - fromUtc) } as Window,
    isToday: date === todayIn(tz, now),
  }
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Backend "local" strings look like "30/10/2026 19:36:04" (site timezone). */
export function parseLocal(local: string | null | undefined) {
  if (!local) return null
  const m = local.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/)
  if (!m) return null
  const [, dd, mm, yyyy, hh, min] = m
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` }
}

export function formatLocalDateTime(local: string | null | undefined): string {
  const p = parseLocal(local)
  if (!p) return '—'
  return `${formatDate(p.date).replace(/ \d{4}$/, '')}, ${p.time}`
}

export function formatClock(utcMs: number, tz?: string): string {
  return new Date(utcMs).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: tz })
}

/** 18.4 -> "18m 24s"; 75.5 -> "1h 15m" */
export function formatMinutes(min: number | null | undefined): string {
  if (min == null || Number.isNaN(min)) return '—'
  if (min < 1) return `${Math.round(min * 60)}s`
  if (min < 60) {
    const m = Math.floor(min)
    const s = Math.round((min - m) * 60)
    return s ? `${m}m ${s}s` : `${m}m`
  }
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return m ? `${h}h ${m}m` : `${h}h`
}
