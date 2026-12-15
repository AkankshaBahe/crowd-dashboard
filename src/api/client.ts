import { API_BASE_URL } from '../lib/config'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let authToken: string | null = null
let onUnauthorized: (() => void) | null = null

export function setAuthToken(token: string | null) {
  authToken = token
}

export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn
}

/**
 * Short-lived memory cache for analytics of finished time windows. The API can take
 * 20 s per call, and figures for a past day no longer change while someone is browsing.
 */
const CACHE_TTL_MS = 10 * 60_000
const CACHE_MAX = 200
const cache = new Map<string, { at: number; data: unknown }>()

export function clearCache() {
  cache.clear()
}

export async function cachedPost<T>(path: string, body: { toUtc: number }, signal?: AbortSignal): Promise<T> {
  // A window that ends "now" is still growing, so always fetch it.
  const finished = body.toUtc < Date.now() - 60_000
  const key = `${path} ${JSON.stringify(body)}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data as T

  const data = await request<T>(path, { method: 'POST', body, signal })
  if (finished && !signal?.aborted) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!)
    cache.set(key, { at: Date.now(), data })
  }
  return data
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  auth?: boolean
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, auth = true } = opts
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'Unable to reach the server. Check your connection and try again.')
  }

  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!res.ok) {
    const d = data as { errorMessage?: string; error?: string; message?: string } | null
    const message = d?.errorMessage || d?.error || d?.message || `Request failed (${res.status})`
    if (res.status === 401 && auth) onUnauthorized?.()
    throw new ApiError(res.status, message)
  }
  return data as T
}
