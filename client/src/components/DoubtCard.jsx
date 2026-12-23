import { Link } from 'react-router-dom'
import { formatDate } from '../utils/formatDate'

function DoubtCard({ doubt, role, onDelete, onResolve, busyId }) {
  const canEdit = role === 'student' && doubt.status === 'open'
  const canResolve = role === 'student' && doubt.status === 'answered'

  return (
    <article className="doubt-card">
      <div className="doubt-card-main">
        <div className="doubt-card-topline">
          <span className={`status-pill status-${doubt.status}`}>{doubt.status}</span>
          <span className="doubt-subject">{doubt.subject}</span>
        </div>
        <Link className="doubt-title" to={`/doubts/${doubt._id}`}>{doubt.title}</Link>
        <p className="doubt-description">{doubt.description}</p>
        <div className="doubt-meta">
          {role === 'teacher' && <span>By {doubt.student?.name || 'Student'}</span>}
          <span>{formatDate(doubt.createdAt)}</span>
        </div>
      </div>
      <div className="doubt-card-actions">
        {canEdit && <Link className="text-action" to={`/doubts/${doubt._id}/edit`}>Edit</Link>}
        {canEdit && (
          <button
            className="text-action danger-action"
            disabled={busyId === doubt._id}
            onClick={() => onDelete(doubt)}
            type="button"
          >
            Delete
          </button>
        )}
        {canResolve && (
          <button
            className="small-button"
            disabled={busyId === doubt._id}
            onClick={() => onResolve(doubt)}
            type="button"
          >
            {busyId === doubt._id ? 'Resolving…' : 'Resolve'}
          </button>
        )}
      </div>
    </article>
  )
}

export default DoubtCard
