import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { doubtApi } from '../api/api'
import { formatDate } from '../utils/formatDate'
import { useAuth } from '../context/useAuth'

function DoubtDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doubt, setDoubt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [validationError, setValidationError] = useState('')

  const loadDoubt = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await doubtApi.get(id)
      setDoubt(result.doubt)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    let active = true
    doubtApi.get(id)
      .then(({ doubt: loadedDoubt }) => {
        if (active) {
          setDoubt(loadedDoubt)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  async function handleAnswer(event) {
    event.preventDefault()
    const body = answer.trim()
    if (body.length < 1 || body.length > 5000) {
      setValidationError('Answer must be between 1 and 5000 characters.')
      return
    }
    setBusy(true)
    setError('')
    setValidationError('')
    try {
      await doubtApi.answer(id, body)
      setAnswer('')
      await loadDoubt()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleResolve() {
    setBusy(true)
    setError('')
    try {
      await doubtApi.resolve(id)
      await loadDoubt()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${doubt.title}"? This cannot be undone.`)) return
    setBusy(true)
    setError('')
    try {
      await doubtApi.delete(id)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  if (loading) {
    return <div className="inline-loading page-content" role="status"><span className="spinner" /> Loading doubt…</div>
  }
  if (error && !doubt) {
    return <main className="page-content"><div className="notice-error" role="alert">{error}</div><Link className="back-link" to="/">← Back to dashboard</Link></main>
  }
  if (!doubt) return null

  const isOwner = user.role === 'student' && doubt.student?._id === user.id
  const isTeacher = user.role === 'teacher'
  const canEdit = isOwner && doubt.status === 'open'
  const canAnswer = isTeacher && doubt.status === 'open'
  const canResolve = isOwner && doubt.status === 'answered'

  return (
    <main className="page-content detail-page">
      <Link className="back-link" to="/">← Back to dashboard</Link>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <article className="content-card">
        <div className="detail-topline">
          <span className={`status-pill status-${doubt.status}`}>{doubt.status}</span>
          <span className="doubt-subject">{doubt.subject}</span>
          <span className="detail-date">{formatDate(doubt.createdAt)}</span>
        </div>
        <h1>{doubt.title}</h1>
        <p className="detail-author">Asked by {doubt.student?.name || 'Student'}</p>
        <div className="detail-description">{doubt.description}</div>

        {doubt.answer && (
          <section className="answer-panel">
            <div className="answer-heading">
              <div>
                <span className="eyebrow">TEACHER RESPONSE</span>
                <h2>Answer</h2>
              </div>
              <span className="answer-author">{doubt.answer.teacher?.name || 'Teacher'} · {formatDate(doubt.answer.createdAt)}</span>
            </div>
            <p className="answer-body">{doubt.answer.body}</p>
          </section>
        )}

        <div className="detail-actions">
          {canEdit && <Link className="secondary-button" to={`/doubts/${id}/edit`}>Edit doubt</Link>}
          {canEdit && <button className="secondary-button danger-action" disabled={busy} onClick={handleDelete} type="button">Delete</button>}
          {canResolve && <button className="primary-button" disabled={busy} onClick={handleResolve} type="button">{busy ? 'Resolving…' : 'Mark resolved'}</button>}
        </div>

        {canAnswer && (
          <form className="answer-form" onSubmit={handleAnswer} noValidate>
            <label htmlFor="teacher-answer">Your answer</label>
            <textarea
              id="teacher-answer"
              maxLength={5000}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Write a helpful explanation…"
              rows={6}
              value={answer}
            />
            <span className="field-hint">{answer.trim().length}/5000 characters</span>
            {(validationError || error) && <p className="form-error" role="alert">{validationError || error}</p>}
            <button className="primary-button" disabled={busy} type="submit">{busy ? 'Submitting…' : 'Submit answer'}</button>
          </form>
        )}
      </article>
    </main>
  )
}

export default DoubtDetail
