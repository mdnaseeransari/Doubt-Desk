import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { doubtApi } from '../api/api'
import DoubtCard from '../components/DoubtCard'
import { useAuth } from '../context/useAuth'

const EMPTY_COUNTS = { open: 0, answered: 0, resolved: 0 }
const STATUSES = ['all', 'open', 'answered', 'resolved']
const SUBJECTS = ['DSA', 'DBMS', 'OS', 'Web Development', 'Maths', 'Other']

function fetchDashboard(filters) {
  return Promise.all([
    doubtApi.list(filters),
    doubtApi.stats(),
  ])
}

function Dashboard() {
  const { user } = useAuth()
  const [filters, setFilters] = useState({ status: '', subject: '', search: '', page: 1, limit: 10 })
  const [searchInput, setSearchInput] = useState('')
  const [doubts, setDoubts] = useState([])
  const [counts, setCounts] = useState(EMPTY_COUNTS)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [listResult, statsResult] = await fetchDashboard(filters)
      setDoubts(listResult.doubts)
      setPagination(listResult.pagination)
      setCounts(statsResult.counts)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    let active = true
    fetchDashboard(filters)
      .then(([listResult, statsResult]) => {
        if (active) {
          setDoubts(listResult.doubts)
          setPagination(listResult.pagination)
          setCounts(statsResult.counts)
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
  }, [filters])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => ({ ...current, search: searchInput.trim(), page: 1 }))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }))
  }

  async function handleDelete(doubt) {
    if (!window.confirm(`Delete "${doubt.title}"? This cannot be undone.`)) return
    setBusyId(doubt._id)
    setError('')
    try {
      await doubtApi.delete(doubt._id)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function handleResolve(doubt) {
    setBusyId(doubt._id)
    setError('')
    try {
      await doubtApi.resolve(doubt._id)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <main className="dashboard-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">{user.role === 'teacher' ? 'TEACHER DESK' : 'STUDENT DESK'}</span>
          <h1>{user.role === 'teacher' ? 'Doubt queue' : 'Your doubts'}</h1>
          <p>{user.role === 'teacher' ? 'Review questions and help students move forward.' : 'Ask a question, follow its progress, and get unstuck.'}</p>
        </div>
        {user.role === 'student' && <Link className="primary-button" to="/doubts/new">＋ Ask a doubt</Link>}
      </div>

      <section className="stat-grid" aria-label="Doubt status counts">
        {['open', 'answered', 'resolved'].map((status) => (
          <div className={`stat-card stat-${status}`} key={status}>
            <span className="stat-label">{status}</span>
            <strong>{counts[status] ?? 0}</strong>
            <span className="stat-caption">{status === 'open' ? 'Waiting for an answer' : status === 'answered' ? 'Ready for review' : 'Completed questions'}</span>
          </div>
        ))}
      </section>

      <section className="list-section">
        <div className="list-heading">
          <div>
            <h2>{user.role === 'teacher' ? 'All questions' : 'Question history'}</h2>
            <p>{pagination.total} {pagination.total === 1 ? 'doubt' : 'doubts'}</p>
          </div>
        </div>
        <div className="filter-bar">
          <label className="search-control">
            <span className="sr-only">Search titles</span>
            <span aria-hidden="true">⌕</span>
            <input
              maxLength={120}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search titles…"
              type="search"
              value={searchInput}
            />
          </label>
          <label className="filter-control">
            <span className="sr-only">Filter by status</span>
            <select onChange={(event) => updateFilter('status', event.target.value)} value={filters.status}>
              {STATUSES.map((status) => <option key={status} value={status === 'all' ? '' : status}>{status === 'all' ? 'All statuses' : status}</option>)}
            </select>
          </label>
          <label className="filter-control">
            <span className="sr-only">Filter by subject</span>
            <select onChange={(event) => updateFilter('subject', event.target.value)} value={filters.subject}>
              <option value="">All subjects</option>
              {SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
            </select>
          </label>
        </div>

        {error && <div className="notice-error" role="alert">{error}</div>}
        {loading ? (
          <div className="inline-loading" role="status"><span className="spinner" /> Loading doubts…</div>
        ) : doubts.length ? (
          <>
            <div className="doubt-list">
              {doubts.map((doubt) => (
                <DoubtCard
                  busyId={busyId}
                  doubt={doubt}
                  key={doubt._id}
                  onDelete={handleDelete}
                  onResolve={handleResolve}
                  role={user.role}
                />
              ))}
            </div>
            <div className="pagination">
              <span>Page {pagination.page} of {Math.max(pagination.pages, 1)}</span>
              <div>
                <button
                  disabled={filters.page <= 1}
                  onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
                  type="button"
                >
                  Previous
                </button>
                <button
                  disabled={!pagination.pages || filters.page >= pagination.pages}
                  onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
                  type="button"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">?</span>
            <h3>{filters.search || filters.status || filters.subject ? 'No matching doubts' : 'Nothing here yet'}</h3>
            <p>{filters.search || filters.status || filters.subject ? 'Try changing your filters.' : user.role === 'teacher' ? 'New student questions will appear here.' : 'Post your first question and your teacher can help.'}</p>
            {user.role === 'student' && !filters.search && !filters.status && !filters.subject && <Link className="primary-button" to="/doubts/new">Ask your first doubt</Link>}
          </div>
        )}
      </section>
    </main>
  )
}

export default Dashboard
