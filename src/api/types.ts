export interface Zone {
  zoneId: string
  name: string
  securityLevel: 'high' | 'medium' | 'low'
}

export interface Site {
  siteId: string
  name: string
  city: string
  country: string
  timezone: string
  zones: Zone[]
}

export interface RangeQuery {
  siteId: string
  fromUtc: number
  toUtc: number
}

export interface FootfallResponse extends RangeQuery {
  footfall: number
}

export interface DwellResponse extends RangeQuery {
  avgDwellMinutes: number
  dwellRecords: number
}

export interface OccupancyBucket {
  utc: number
  local: string
  avg: number
}

export interface OccupancyResponse extends RangeQuery {
  timezone: string
  buckets: OccupancyBucket[]
}

export interface DemographicsBucket {
  utc: number
  local: string
  male: number
  female: number
}

export interface DemographicsResponse extends RangeQuery {
  timezone: string
  buckets: DemographicsBucket[]
}

export interface EntryExitRecord {
  personId: string
  personName: string
  gender?: string
  zoneId: string
  zoneName: string
  severity: string
  entryUtc: number
  entryLocal: string
  exitUtc: number | null
  exitLocal: string | null
  dwellMinutes: number | null
}

export interface EntryExitResponse {
  siteId: string
  totalRecords: number
  totalPages: number
  pageNumber: number
  pageSize: number
  records: EntryExitRecord[]
}
