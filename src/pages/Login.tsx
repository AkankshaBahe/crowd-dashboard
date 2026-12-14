import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Logo, MeshPattern } from '../components/Brand'
import { Icon } from '../components/Icon'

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
      setError('Enter your login ID and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      const msg = (err as Error).message
      setError(/invalid credentials/i.test(msg) ? 'Invalid login ID or password.' : msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login">
      <div className="login-bg" aria-hidden="true" />
      <h1 className="login-welcome">
        Welcome to the
        <br />
        Crowd Management System
      </h1>

      <form className="login-card" onSubmit={onSubmit} noValidate>
        <div className="login-card-head">
          <MeshPattern className="mesh" />
          <Logo />
        </div>
        <div className="login-card-body">
          <label className={`float-field ${email ? 'filled' : ''}`}>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              autoFocus
            />
            <span>
              Log In <em>*</em>
            </span>
          </label>

          <label className={`float-field ${password ? 'filled' : ''}`}>
            <input
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!error}
            />
            <span>
              Password <em>*</em>
            </span>
            <button
              type="button"
              className="icon-btn eye"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              aria-pressed={show}
            >
              <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </label>

          {error && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={14} /> {error}
            </p>
          )}

          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Logging in…' : 'Login'}
          </button>
        </div>
      </form>
    </div>
  )
}
