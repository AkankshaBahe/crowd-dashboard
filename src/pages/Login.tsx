import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Layout'

export function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/overview'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to={from} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      const msg = (err as Error).message
      setError(/invalid credentials/i.test(msg) ? 'Invalid email or password.' : msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login">
      <section className="login-hero" aria-hidden="true">
        <Logo light />
        <div className="hero-copy">
          <h2>Know your venue, live.</h2>
          <p>Occupancy, footfall, dwell time and demographics for every site, in one view.</p>
        </div>
        <div className="hero-stats">
          <div>
            <Icon name="users" size={20} />
            <span>Live occupancy</span>
          </div>
          <div>
            <Icon name="footprints" size={20} />
            <span>Footfall trends</span>
          </div>
          <div>
            <Icon name="clock" size={20} />
            <span>Dwell insights</span>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={onSubmit} noValidate>
          <div className="login-mobile-logo">
            <Logo />
          </div>
          <h1>Welcome to the Crowd Management System</h1>
          <p className="muted">Sign in to continue to your dashboard.</p>

          <label className="field">
            <span>Email / Login ID</span>
            <input
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              autoFocus
            />
          </label>

          <label className="field">
            <span>Password</span>
            <div className="password">
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
              >
                <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
          </label>

          {error && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={15} /> {error}
            </p>
          )}

          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  )
}
