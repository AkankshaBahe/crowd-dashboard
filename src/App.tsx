import { lazy } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { DashboardProvider } from './live/DashboardContext'
import { LiveProvider } from './live/LiveContext'
import { Login } from './pages/Login'

const Overview = lazy(() => import('./pages/Overview').then((m) => ({ default: m.Overview })))
const Entries = lazy(() => import('./pages/Entries').then((m) => ({ default: m.Entries })))

function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return (
    <LiveProvider>
      <DashboardProvider>
        <Outlet />
      </DashboardProvider>
    </LiveProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/overview" element={<Overview />} />
              <Route path="/entries" element={<Entries />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
