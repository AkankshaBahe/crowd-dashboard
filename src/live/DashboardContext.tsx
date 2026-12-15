import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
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
  // null means "today", so it follows the selected site's timezone. A day that has
  // not started yet at the selected site also falls back to that site's today.
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked && picked < today ? picked : today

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
    date,
    setDate: (d) => setPicked(d === today ? null : d),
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
