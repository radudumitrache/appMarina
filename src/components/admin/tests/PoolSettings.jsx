import { useState, useEffect } from 'react'
import '../../css/admin/tests/PoolSettings.css'

const MAX_COUNT = 50

// Settings of one random-test question pool: the course it is linked to (optional) and the number of
// questions in each random test drawn from it.
export default function PoolSettings({ pool, courses, takenCourseIds, onUpdate }) {
  const [count,   setCount]   = useState(String(pool.question_count))
  const [busy,    setBusy]    = useState(false)
  const [error,   setError]   = useState(null)
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => { setCount(String(pool.question_count)) }, [pool.id, pool.question_count])

  const total = pool.auto_count + pool.correction_count
  const dirty = Number(count) !== pool.question_count
  const options = courses.filter(c => c.id === pool.course_id || !takenCourseIds.includes(c.id))

  async function save(patch, markSaved) {
    setBusy(true); setError(null)
    try {
      await onUpdate(patch)
      if (markSaved) setSavedAt(Date.now())
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save the change.')
    } finally { setBusy(false) }
  }

  function handleSaveCount() {
    const n = Number(count)
    if (!Number.isInteger(n) || n < 1 || n > MAX_COUNT) {
      setError(`Enter a whole number between 1 and ${MAX_COUNT}.`)
      return
    }
    save({ question_count: n }, true)
  }

  return (
    <section className="ps">
      <div className="ps-hd">
        <h3 className="ps-title">Pool settings</h3>
      </div>
      <div className="ps-body">
        <div className="ps-stats">
          <span className="ps-stat"><b>{total}</b> {total === 1 ? 'question' : 'questions'} in pool</span>
          <span className="ps-stat"><b>{pool.auto_count}</b> marked automatically</span>
          <span className="ps-stat"><b>{pool.correction_count}</b> need correcting</span>
        </div>

        <label className="ps-field">
          <span>Linked course</span>
          <select
            className="ps-select"
            value={pool.course_id ?? ''}
            disabled={busy}
            onChange={e => save({ course_id: e.target.value === '' ? null : Number(e.target.value) })}
          >
            <option value="">Not linked</option>
            {options.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>

        <label className="ps-field">
          <span>Questions per random test</span>
          <input
            className="ps-input"
            type="number" min="1" max={MAX_COUNT}
            value={count}
            onChange={e => { setCount(e.target.value); setSavedAt(null) }}
            onKeyDown={e => e.key === 'Enter' && handleSaveCount()}
          />
          <button className="ps-btn" onClick={handleSaveCount} disabled={busy || !dirty}>Save</button>
          {savedAt && !dirty && <span className="ps-saved">Saved</span>}
        </label>

        {!pool.course_id && (
          <p className="ps-hint">This pool is not linked to a course, so students cannot use it yet. Link it to a course to start using it.</p>
        )}
        {pool.course_id && total === 0 && (
          <p className="ps-hint">The pool is empty, so students practise from the course's tests. Add questions below to start using it.</p>
        )}
        {total > 0 && total < pool.question_count && (
          <p className="ps-hint">The pool has fewer questions than this number, so each random test will use all {total}.</p>
        )}
      </div>
      {error && <p className="ps-error">{error}</p>}
    </section>
  )
}
