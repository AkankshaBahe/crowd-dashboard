import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api/endpoints'
import type { Site } from '../api/types'
import { useAsync } from '../lib/useAsync'
import { todayIn } from '../lib/time'

const SITE_KEY = 'cms.siteId'

interface DashboardValue {
  sites: Site[]
  sitesLoading: boolean
  sitesError: string | null
  reloadSites: () => void
  site: Site | null
  setSiteId: (id: string) => void
  /** Selected day, YYYY-MM-DD in the site's timezone. */
  date: string
  setDate: (d: string) => void
  today: string
}

const DashboardContext = createContext<DashboardValue | null>(null)

export function DashboardProvider({ children }: { children: ReactNode }) {
  const sitesQ = useAsync((signal) => api.sites(signal), [])
  const sites = useMemo(() => sitesQ.data ?? [], [sitesQ.data])
  const [siteId, setSiteIdState] = useState<string | null>(() => localStorage.getItem(SITE_KEY))
  const site = sites.find((s) => s.siteId === siteId) ?? sites[0] ?? null
  const tz = site?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const today = todayIn(tz)
  const [date, setDate] = useState<string | null>(null)

  // Default to "today" in the selected site's timezone.
  useEffect(() => {
    if (site) setDate((d) => d ?? todayIn(site.timezone))
  }, [site])

  const value: DashboardValue = {
    sites,
    sitesLoading: sitesQ.loading,
    sitesError: sitesQ.error,
    reloadSites: sitesQ.reload,
    site,
    setSiteId: (id) => {
      localStorage.setItem(SITE_KEY, id)
      setSiteIdState(id)
    },
    date: date ?? today,
    setDate,
    today,
  }
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDashboard(): DashboardValue {
  const ctx = useContext(DashboardContext)
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardProvider>')
  return ctx
}
