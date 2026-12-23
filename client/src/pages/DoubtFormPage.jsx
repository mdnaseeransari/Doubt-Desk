import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { doubtApi } from '../api/api'
import DoubtForm from '../components/DoubtForm'

function DoubtFormPage({ mode }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [initialValue, setInitialValue] = useState(null)
  const [loading, setLoading] = useState(mode === 'edit')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode !== 'edit') return undefined
    let active = true
    doubtApi.get(id)
      .then(({ doubt }) => {
        if (active) {
          if (doubt.status !== 'open') {
            setError('Only open doubts can be edited.')
          } else {
            setInitialValue(doubt)
          }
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
  }, [id, mode])

  async function handleSubmit(values) {
    setBusy(true)
    setError('')
    try {
      if (mode === 'edit') {
        await doubtApi.update(id, values)
        navigate(`/doubts/${id}`)
      } else {
        const { doubt } = await doubtApi.create(values)
        navigate(`/doubts/${doubt._id}`)
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <div className="inline-loading page-content" role="status"><span className="spinner" /> Loading doubt…</div>
  }

  return (
    <main className="page-content form-page">
      <Link className="back-link" to={mode === 'edit' ? `/doubts/${id}` : '/'}>← Back</Link>
      <section className="content-card">
        <span className="eyebrow">{mode === 'edit' ? 'UPDATE YOUR QUESTION' : 'ASK YOUR TEACHER'}</span>
        <h1>{mode === 'edit' ? 'Edit your doubt' : 'Ask a doubt'}</h1>
        <p className="content-intro">{mode === 'edit' ? 'Make changes while your question is still open.' : 'Share enough detail to help your teacher understand what you need.'}</p>
        {error && <div className="notice-error" role="alert">{error}</div>}
        {(mode === 'create' || initialValue) && (
          <DoubtForm
            busy={busy}
            error={error}
            initialValue={initialValue || {}}
            onSubmit={handleSubmit}
            submitLabel={mode === 'edit' ? 'Save changes' : 'Post doubt'}
          />
        )}
      </section>
    </main>
  )
}

export default DoubtFormPage
