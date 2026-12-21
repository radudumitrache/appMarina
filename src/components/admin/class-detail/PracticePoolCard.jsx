import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPracticePool, createPracticePool, setPracticeCount } from '../../../api/departments'
import '../../css/admin/class-detail/PracticePoolCard.css'

const MAX_COUNT = 50

export default function PracticePoolCard({ departmentId }) {
  const navigate = useNavigate()
  const [pool, setPool]       = useState(null)
  const [count, setCount]     = useState('10')
  const [busy, setBusy]       = useState(false)
  const [error, setError]     = useState(null)
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    getPracticePool(departmentId)
      .then(({ data }) => { setPool(data); setCount(String(data.question_count)) })
      .catch(() => setError('Could not load the question pool.'))
  }, [departmentId])

  const editPool = (testId) => navigate('/admin/tests', { state: { openTestId: testId } })

  async function handleCreate() {
    setBusy(true); setError(null)
    try {
      const { data } = await createPracticePool(departmentId)
      setPool(data)
      editPool(data.test_id)
    } catch {
      setError('Could not create the question pool.')
    } finally { setBusy(false) }
  }

  async function handleSaveCount() {
    const n = Number(count)
    if (!Number.isInteger(n) || n < 1 || n > MAX_COUNT) {
      setError(`Enter a whole number between 1 and ${MAX_COUNT}.`)
      return
    }
    setBusy(true); setError(null)
    try {
      const { data } = await setPracticeCount(departmentId, n)
      setPool(data); setCount(String(data.question_count)); setSavedAt(Date.now())
    } catch {
      setError('Could not save the number of questions.')
    } finally { setBusy(false) }
  }

  if (!pool) {
    return error ? <section className="ppc"><p className="ppc-error">{error}</p></section> : null
  }

  const total = pool.auto_count + pool.correction_count
  const dirty = Number(count) !== pool.question_count

  return (
    <section className="ppc">
      <div className="ppc-hd">
        <h3 className="ppc-title">Random test pool</h3>
        {pool.test_id && (
          <button className="ppc-btn" onClick={() => editPool(pool.test_id)}>Edit pool questions</button>
        )}
      </div>

      {!pool.test_id ? (
        <div className="ppc-empty">
          <p>Students in this department draw random tests from the tests assigned to them. Create a pool to
            use a dedicated set of questions instead, including questions your trainer corrects by hand.</p>
          <button className="ppc-btn ppc-btn--primary" onClick={handleCreate} disabled={busy}>Create question pool</button>
        </div>
      ) : (
        <div className="ppc-body">
          <div className="ppc-stats">
            <span className="ppc-stat"><b>{total}</b> questions in pool</span>
            <span className="ppc-stat"><b>{pool.auto_count}</b> marked automatically</span>
            <span className="ppc-stat"><b>{pool.correction_count}</b> need correcting</span>
          </div>
          <label className="ppc-field">
            <span>Questions per random test</span>
            <input
              className="ppc-input"
              type="number" min="1" max={MAX_COUNT}
              value={count}
              onChange={e => { setCount(e.target.value); setSavedAt(null) }}
              onKeyDown={e => e.key === 'Enter' && handleSaveCount()}
            />
            <button className="ppc-btn" onClick={handleSaveCount} disabled={busy || !dirty}>Save</button>
            {savedAt && !dirty && <span className="ppc-saved">Saved</span>}
          </label>
          {total === 0 && <p className="ppc-hint">The pool is empty, so students still practise from their tests. Add questions to start using it.</p>}
          {total > 0 && total < pool.question_count && (
            <p className="ppc-hint">The pool has fewer questions than this number, so each random test will use all {total}.</p>
          )}
        </div>
      )}
      {error && <p className="ppc-error">{error}</p>}
    </section>
  )
}
