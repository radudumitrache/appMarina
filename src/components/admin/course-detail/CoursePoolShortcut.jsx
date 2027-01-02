import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPools, createPool } from '../../../api/pools'
import '../../css/admin/course-detail/CoursePoolShortcut.css'

// Shortcut on a course page to the course's random-test question pool (managed in Tests > Question pools).
export default function CoursePoolShortcut({ courseId, courseTitle }) {
  const navigate = useNavigate()
  const [pool,    setPool]    = useState(undefined)   // undefined = loading, null = none
  const [busy,    setBusy]    = useState(false)
  const [error,   setError]   = useState(null)

  useEffect(() => {
    setPool(undefined); setError(null)
    getPools()
      .then(({ data }) => setPool(data.find(p => String(p.course_id) === String(courseId)) ?? null))
      .catch(() => setPool(null))
  }, [courseId])

  const open = (id) => navigate('/admin/tests', { state: { openTestId: id } })

  async function handleCreate() {
    setBusy(true); setError(null)
    try {
      const { data } = await createPool({ title: `${courseTitle} – question pool`, course_id: Number(courseId) })
      open(data.id)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create the question pool.')
      setBusy(false)
    }
  }

  if (pool === undefined) return null
  const total = pool ? pool.auto_count + pool.correction_count : 0

  return (
    <div className="cps">
      <span className="cps-label">Question pool</span>
      {pool ? (
        <>
          <span className="cps-name">{pool.title}</span>
          <span className="cps-meta">{total} {total === 1 ? 'question' : 'questions'} · {pool.question_count} per test</span>
          <button className="cps-btn" onClick={() => open(pool.id)}>Open pool</button>
        </>
      ) : (
        <>
          <span className="cps-empty">No question pool for this course</span>
          <button className="cps-btn" onClick={handleCreate} disabled={busy}>Create pool</button>
        </>
      )}
      {error && <span className="cps-error">{error}</span>}
    </div>
  )
}
