import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
    } else if (q.type === 'short' || q.type === 'argument') {
      if (typeof val === 'string' && val.trim()) list.push({ exercise: q.id, text_answer: val })
    }
  }
  return list
}

export default function PracticeTest() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phase, setPhase] = useState('setup')            // setup | taking | results
  const [pool, setPool] = useState(null)                 // null = loading
  const [selectedId, setSelectedId] = useState(null)   // one course at a time
  const [attempt, setAttempt] = useState(null)           // { id, questions }
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [autoStarting, setAutoStarting] = useState(false)   // arrived from a course's Random test row
  const autoStarted = useRef(false)

  useEffect(() => {
    getPracticePool()
      .then(res => {
        setPool(res.data)
        const wanted = Number(params.get('course'))   // set by a course's "Random test" row
        const match = res.data.find(c => c.id === wanted)
        setSelectedId(match?.id ?? res.data[0]?.id ?? null)
        if (match && params.get('start') === '1' && !autoStarted.current) {
          autoStarted.current = true   // generate the test straight away, without asking which course
          setAutoStarting(true)
          begin(match.id).finally(() => setAutoStarting(false))
        }
      })
      .catch(() => { setPool([]); setError('Could not load your courses.') })
  }, [])

  const selectedCourse = (pool ?? []).find(c => c.id === selectedId) ?? null
  const available = selectedCourse?.question_count ?? 0
  const drawSize = selectedCourse?.draw_size ?? COUNT

  const handleStart = () => begin(selectedId)

  async function begin(courseId) {
    setBusy(true)
    setError('')
    try {
      const res = await startPractice(courseId, COUNT)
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
            Pick a course and get random questions from it. Practice runs don't affect your official grades.
          </p>
        </header>

        {error && <p className="pp-error" role="alert">{error}</p>}

        {phase === 'setup' && (
          pool === null || autoStarting ? <p className="pp-note">{autoStarting ? 'Preparing your test…' : 'Loading…'}</p> :
          pool.length === 0 ? (
            <p className="pp-note">
              There are no questions to practise with yet. Practice questions come from a course's question pool,
              or from the published tests in your courses.
            </p>
          ) : (
            <section className="pp-card">
              <div className="pp-card-head">
                <span className="pp-card-title">Choose a course</span>
              </div>
              <ul className="pp-tests">
                {pool.map(c => (
                  <li key={c.id}>
                    <label className="pp-test">
                      <input type="radio" name="pp-course" checked={selectedId === c.id} onChange={() => setSelectedId(c.id)} />
                      <span className="pp-test-title">
                        {c.title}
                        {c.kind === 'pool' && <span className="pp-tag">Question pool</span>}
                      </span>
                      <span className="pp-test-count">
                        {Math.min(c.draw_size ?? COUNT, c.question_count)} questions
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="pp-actions">
                <span className="pp-note">
                  {available === 0 ? 'Select a course.' : `Your test will have ${Math.min(drawSize, available)} questions.`}
                </span>
                <button className="pp-btn pp-btn--primary" disabled={busy || available === 0} onClick={handleStart}>
                  {busy ? 'Starting…' : `Start practice (${Math.min(drawSize, available) || drawSize} questions)`}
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
