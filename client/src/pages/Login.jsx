import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const normalizedEmail = email.trim()
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8 || password.length > 128 || new TextEncoder().encode(password).length > 72) {
      setError('Password must be 8-128 characters and at most 72 UTF-8 bytes.')
      return
    }

    setSubmitting(true)
    try {
      await login({ email: normalizedEmail, password })
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">LEARN WITHOUT THE ROADBLOCKS</span>
        <h1>Every question deserves a clear answer.</h1>
        <p>Sign in to ask, follow, and resolve your questions with the people who can help.</p>
        <div className="auth-points">
          <div className="auth-point"><span className="point-check">✓</span> Keep all your questions in one place</div>
          <div className="auth-point"><span className="point-check">✓</span> Get help from your teaching team</div>
          <div className="auth-point"><span className="point-check">✓</span> Track every answer through resolution</div>
        </div>
      </section>
      <section className="auth-card" aria-labelledby="login-heading">
        <h2 id="login-heading">Welcome back</h2>
        <p className="auth-subtitle">Log in to continue to your desk.</p>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              autoComplete="email"
              id="login-email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              autoComplete="current-password"
              id="login-password"
              maxLength={128}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              type="password"
              value={password}
            />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="submit-button" disabled={submitting} type="submit">
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">New to Doubt Desk? <Link to="/register">Create an account</Link></p>
      </section>
    </main>
  )
}

export default Login
