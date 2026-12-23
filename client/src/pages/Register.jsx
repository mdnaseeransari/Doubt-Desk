import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const normalizedName = name.trim()
    const normalizedEmail = email.trim()
    if (normalizedName.length < 2 || normalizedName.length > 80) {
      setError('Name must be between 2 and 80 characters.')
      return
    }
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
      await register({ name: normalizedName, email: normalizedEmail, password })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">YOUR NEXT ANSWER STARTS HERE</span>
        <h1>Make room for curiosity.</h1>
        <p>Create your student account and keep your learning moving forward, one question at a time.</p>
        <div className="auth-points">
          <div className="auth-point"><span className="point-check">✓</span> Free account for every student</div>
          <div className="auth-point"><span className="point-check">✓</span> Your questions stay organized</div>
          <div className="auth-point"><span className="point-check">✓</span> Follow answers from open to resolved</div>
        </div>
      </section>
      <section className="auth-card" aria-labelledby="register-heading">
        <h2 id="register-heading">Create your account</h2>
        <p className="auth-subtitle">A few details and you’re ready to go.</p>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="register-name">Full name</label>
            <input
              autoComplete="name"
              id="register-name"
              maxLength={80}
              minLength={2}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              required
              type="text"
              value={name}
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-email">Email address</label>
            <input
              autoComplete="email"
              id="register-email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <input
              autoComplete="new-password"
              id="register-password"
              maxLength={128}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
              type="password"
              value={password}
            />
            <span className="field-hint">8-128 characters; up to 72 UTF-8 bytes.</span>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="submit-button" disabled={submitting} type="submit">
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </section>
    </main>
  )
}

export default Register
