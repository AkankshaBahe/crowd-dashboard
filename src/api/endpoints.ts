import { request } from './client'
import type {
  DemographicsResponse,
  DwellResponse,
  EntryExitResponse,
  FootfallResponse,
  OccupancyResponse,
  RangeQuery,
  Site,
} from './types'

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string }>('/api/auth/login', { method: 'POST', body: { email, password }, auth: false }),

  sites: (signal?: AbortSignal) => request<Site[]>('/api/sites', { signal }),

  footfall: (q: RangeQuery, signal?: AbortSignal) =>
    request<FootfallResponse>('/api/analytics/footfall', { method: 'POST', body: q, signal }),

  dwell: (q: RangeQuery, signal?: AbortSignal) =>
    request<DwellResponse>('/api/analytics/dwell', { method: 'POST', body: q, signal }),

  occupancy: (q: RangeQuery, signal?: AbortSignal) =>
    request<OccupancyResponse>('/api/analytics/occupancy', { method: 'POST', body: q, signal }),

  demographics: (q: RangeQuery, signal?: AbortSignal) =>
    request<DemographicsResponse>('/api/analytics/demographics', { method: 'POST', body: q, signal }),

  entryExit: (q: RangeQuery & { pageSize: number; pageNumber: number }, signal?: AbortSignal) =>
    request<EntryExitResponse>('/api/analytics/entry-exit', { method: 'POST', body: q, signal }),
}
