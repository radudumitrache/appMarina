import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../../components/crew/NavBar'
import { ExercisePanel } from '../../components/crew/test-taker/PanelView'
import PracticeResults from '../../components/crew/practice/PracticeResults'
import { getPracticePool, startPractice, submitPractice } from '../../api/practice'
import '../css/crew/PracticeTest.css'

const COUNT = 10

// Turn the answers map into the payload the API expects, per question type.
function buildAnswers(questions, answers) {
  const list = []
  for (const q of questions) {
    const val = answers[q.id]
    if (q.type === 'mcq') {
      if (Array.isArray(val) && val.length) list.push({ exercise: q.id, selected_option_ids: val })
    } else if (q.type === 'tf') {
      if (val === true || val === false) list.push({ exercise: q.id, selected_tf: val })
    } else if (q.type === 'gap_fill') {
      if (val) list.push({ exercise: q.id, text_answer: val })
    } else if (q.type === 'arrange') {
      if (Array.isArray(val) && val.length) list.push({ exercise: q.id, text_answer: val.join(',') })
    }
  }
  return list
}

export default function PracticeTest() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState('setup')            // setup | taking | results
  const [pool, setPool] = useState(null)                 // null = loading
  const [selected, setSelected] = useState(new Set())
  const [attempt, setAttempt] = useState(null)           // { id, questions }
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getPracticePool()
      .then(res => {
        setPool(res.data)
        setSelected(new Set(res.data.map(t => t.id)))
      })
      .catch(() => { setPool([]); setError('Could not load your tests.') })
  }, [])

  const available = useMemo(
    () => (pool ?? []).filter(t => selected.has(t.id)).reduce((s, t) => s + t.question_count, 0),
    [pool, selected],
  )

  function toggle(id) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleStart() {
    setBusy(true)
    setError('')
    try {
      const allSelected = selected.size === pool.length
      const res = await startPractice(allSelected ? [] : [...selected], COUNT)
      setAttempt(res.data)
      setAnswers({})
      setResult(null)
      setPhase('taking')
      window.scrollTo?.(0, 0)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not start the practice test.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit() {
    setBusy(true)
    setError('')
    try {
      const res = await submitPractice(attempt.id, buildAnswers(attempt.questions, answers))
      setResult(res.data)
      setPhase('results')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not submit your answers.')
    } finally {
      setBusy(false)
    }
  }

  const answeredCount = attempt ? buildAnswers(attempt.questions, answers).length : 0

  return (
    <div className="pp-page">
      <NavBar />
      <main className="pp-main">
        <header className="pp-head">
          <button className="pp-back" onClick={() => navigate('/crew/modules')}>← Courses</button>
          <h1 className="pp-title">Practice test</h1>
          <p className="pp-sub">
            {COUNT} random questions from the tests you have access to. Practice runs don't affect your grades.
          </p>
        </header>

        {error && <p className="pp-error" role="alert">{error}</p>}

        {phase === 'setup' && (
          pool === null ? <p className="pp-note">Loading…</p> :
          pool.length === 0 ? (
            <p className="pp-note">
              There are no questions to practise with yet. Practice questions come from published tests in your classes
              (multiple choice, true/false, gap fill and arrange).
            </p>
          ) : (
            <section className="pp-card">
              <div className="pp-card-head">
                <span className="pp-card-title">Draw questions from</span>
                <div className="pp-links">
                  <button className="pp-link" onClick={() => setSelected(new Set(pool.map(t => t.id)))}>Select all</button>
                  <button className="pp-link" onClick={() => setSelected(new Set())}>Select none</button>
                </div>
              </div>
              <ul className="pp-tests">
                {pool.map(t => (
                  <li key={t.id}>
                    <label className="pp-test">
                      <input type="checkbox" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
                      <span className="pp-test-title">{t.title}</span>
                      <span className="pp-test-count">{t.question_count} questions</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="pp-actions">
                <span className="pp-note">
                  {available === 0 ? 'Select at least one test.' : `${Math.min(COUNT, available)} of ${available} available questions will be used.`}
                </span>
                <button className="pp-btn pp-btn--primary" disabled={busy || available === 0} onClick={handleStart}>
                  {busy ? 'Starting…' : `Start practice (${Math.min(COUNT, available) || COUNT} questions)`}
                </button>
              </div>
            </section>
          )
        )}

        {phase === 'taking' && attempt && (
          <>
            <div className="pp-exercises">
              <ExercisePanel
                panel={{ title: '', exercise_content: { exercises: attempt.questions } }}
                answers={answers}
                setAnswer={(id, val) => setAnswers(prev => ({ ...prev, [id]: val }))}
              />
            </div>
            <div className="pp-actions">
              <span className="pp-note">{answeredCount} of {attempt.questions.length} answered</span>
              <button className="pp-btn pp-btn--primary" disabled={busy} onClick={handleSubmit}>
                {busy ? 'Submitting…' : 'Submit answers'}
              </button>
            </div>
          </>
        )}

        {phase === 'results' && result && (
          <PracticeResults
            questions={attempt.questions}
            result={result}
            answers={answers}
            onAgain={() => { setPhase('setup'); setAttempt(null) }}
            onBack={() => navigate('/crew/modules')}
          />
        )}
      </main>
    </div>
  )
}
