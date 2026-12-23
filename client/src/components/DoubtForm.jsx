import { useState } from 'react'
import { SUBJECTS } from './doubtOptions'

function DoubtForm({ initialValue = {}, submitLabel, busy, error, onSubmit }) {
  const [title, setTitle] = useState(initialValue.title || '')
  const [description, setDescription] = useState(initialValue.description || '')
  const [subject, setSubject] = useState(initialValue.subject || '')
  const [validationError, setValidationError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setValidationError('')

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    if (trimmedTitle.length < 5 || trimmedTitle.length > 160) {
      setValidationError('Title must be between 5 and 160 characters.')
      return
    }
    if (trimmedDescription.length < 10 || trimmedDescription.length > 5000) {
      setValidationError('Description must be between 10 and 5000 characters.')
      return
    }
    if (!SUBJECTS.includes(subject)) {
      setValidationError('Choose a subject from the list.')
      return
    }

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription,
      subject,
    })
  }

  return (
    <form className="doubt-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="doubt-title">Title</label>
        <input
          autoFocus
          id="doubt-title"
          maxLength={160}
          minLength={5}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Summarize your question"
          required
          value={title}
        />
        <span className="field-hint">{title.trim().length}/160 characters (minimum 5)</span>
      </div>
      <div className="form-field">
        <label htmlFor="doubt-subject">Subject</label>
        <select
          id="doubt-subject"
          onChange={(event) => setSubject(event.target.value)}
          required
          value={subject}
        >
          <option value="" disabled>Select a subject</option>
          {SUBJECTS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="doubt-description">Description</label>
        <textarea
          id="doubt-description"
          maxLength={5000}
          minLength={10}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Share the details that will help your teacher understand."
          required
          rows={7}
          value={description}
        />
        <span className="field-hint">{description.trim().length}/5000 characters (minimum 10)</span>
      </div>
      {(validationError || error) && (
        <p className="form-error" role="alert">{validationError || error}</p>
      )}
      <button className="primary-button" disabled={busy} type="submit">
        {busy ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}

export default DoubtForm
