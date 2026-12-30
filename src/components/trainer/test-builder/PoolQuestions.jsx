import { useState } from 'react'
import { ExerciseCard } from './PanelSection'
import { useAuth } from '../../../auth/AuthContext'
import { createTestPanel, createExercise } from '../../../api/tests'
import { Q_TYPES } from '../../../pages/trainer/testBuilderMock'
import '../../css/trainer/test-builder/PanelSection.css'

// Flat question list for a department's random-test pool.
// Questions still live inside an exercise panel on the backend, but the admin
// never sees panels: one is created automatically on the first question.

function flatten(panels) {
  return (panels ?? [])
    .filter(p => p.type === 'exercise')
    .flatMap(p => (p.exercise_content?.exercises ?? []).map(ex => ({ ...ex, _panelId: p.id })))
}

export default function PoolQuestions({ testId, panels, departmentId = null, onChange }) {
  const { user } = useAuth()
  const canWrite = user?.role === 'trainer' || user?.role === 'admin' || !!user?.is_staff

  const [items,    setItems]    = useState(() => flatten(panels))
  const [panelId,  setPanelId]  = useState(
    () => (panels ?? []).find(p => p.type === 'exercise')?.id ?? null
  )
  const [adding,   setAdding]   = useState(false)
  const [type,     setType]     = useState('mcq')
  const [busy,     setBusy]     = useState(false)
  const [error,    setError]    = useState('')

  async function handleAdd() {
    setBusy(true)
    setError('')
    try {
      let pid = panelId
      if (!pid) {
        const res = await createTestPanel(testId, { type: 'exercise', title: 'Questions', order: 0 })
        pid = res.data.id
        setPanelId(pid)
      }
      const res = await createExercise(testId, pid, { type, text: '', order: items.length })
      setItems(prev => [...prev, { ...res.data, _panelId: pid }])
      setAdding(false)
      onChange?.()
    } catch {
      setError('Could not add the question. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function updateLocal(exId, patch) {
    setItems(prev => prev.map(ex => (ex.id === exId ? { ...ex, ...patch } : ex)))
  }

  function deleteLocal(exId) {
    setItems(prev => prev.filter(ex => ex.id !== exId))
    onChange?.()
  }

  return (
    <div className="tb-pool-questions">
      {items.length === 0 && !adding && (
        <div className="tb-q-empty">
          <span>No questions in the pool yet. Add one below.</span>
        </div>
      )}

      {items.map((ex, i) => (
        <ExerciseCard
          key={ex.id}
          exercise={ex}
          panelId={ex._panelId}
          testId={testId}
          departmentId={departmentId}
          index={i}
          onUpdate={updateLocal}
          onDelete={deleteLocal}
          canWrite={canWrite}
        />
      ))}

      {error && <p className="tb-pool-error" role="alert">{error}</p>}

      {adding ? (
        <div className="tb-add-q-panel">
          <span className="tb-add-q-label">Question type</span>
          <div className="tb-q-type-picker">
            {Q_TYPES.map(t => (
              <button
                key={t.id}
                className={`tb-q-type-btn ${type === t.id ? 'tb-q-type-btn--active' : ''}`}
                onClick={() => setType(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="tb-add-q-actions">
            <button className="tb-add-q-cancel" onClick={() => setAdding(false)}>Cancel</button>
            <button className="tb-add-q-confirm" onClick={handleAdd} disabled={busy}>Add Question</button>
          </div>
        </div>
      ) : (
        <button className="tb-add-q-trigger" onClick={() => setAdding(true)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Question
        </button>
      )}
    </div>
  )
}
