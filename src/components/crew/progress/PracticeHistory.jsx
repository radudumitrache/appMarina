import '../../css/crew/progress/PracticeHistory.css'

function gradeClass(pct) {
  if (pct >= 90) return 'grade--pass'
  if (pct >= 70) return 'grade--good'
  if (pct >= 50) return 'grade--warn'
  return 'grade--fail'
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function PracticeHistory({ attempts, onPractice }) {
  return (
    <section className="progress-section">
      <div className="section-head">
        <span className="section-title">Practice History</span>
        <button className="section-link" onClick={onPractice}>Practice now</button>
      </div>

      {attempts.length === 0 ? (
        <p className="ph-empty">No practice tests yet. Try one to check what you know.</p>
      ) : (
        <ul className="ph-list">
          {attempts.slice(0, 10).map(a => {
            const pending = a.pending ?? 0
            const marked = a.total - pending
            const pct = marked ? Math.round((a.score / marked) * 100) : 0
            return (
              <li key={a.id} className="ph-row">
                <span className={`ph-score ${gradeClass(pct)}`}>{a.score}/{a.total}</span>
                <span className="ph-body">
                  <span className="ph-tests">{a.tests.join(', ') || 'Practice test'}</span>
                  <span className="ph-date">{formatDate(a.submitted_at)}</span>
                </span>
                {pending > 0
                  ? <span className="ph-pct">{pending} pending</span>
                  : <span className={`ph-pct ${gradeClass(pct)}`}>{pct}%</span>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
