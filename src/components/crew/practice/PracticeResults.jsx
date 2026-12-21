import RichContent from '../../shared/RichContent'
import '../../css/crew/practice/PracticeResults.css'

export function gradeClass(pct) {
  if (pct >= 90) return 'grade--pass'
  if (pct >= 70) return 'grade--good'
  if (pct >= 50) return 'grade--warn'
  return 'grade--fail'
}

function answerText(q, given, correctAnswer) {
  // Returns { yours, correct } as readable strings.
  if (q.type === 'mcq') {
    const label = ids => (q.options ?? []).filter(o => (ids ?? []).includes(o.id)).map(o => o.text).join(', ')
    return { yours: label(given), correct: label(correctAnswer.option_ids) }
  }
  if (q.type === 'tf') {
    const t = v => (v === true ? 'True' : v === false ? 'False' : '')
    return { yours: t(given), correct: t(correctAnswer.tf) }
  }
  if (q.type === 'gap_fill') return { yours: given ?? '', correct: correctAnswer.word ?? '' }
  if (q.type === 'short' || q.type === 'argument') return { yours: given ?? '', correct: '' }
  const byId = Object.fromEntries((q.arrange_items ?? []).map(i => [i.id, i.text]))
  const order = ids => (ids ?? []).map((id, n) => `${n + 1}. ${byId[id] ?? ''}`).join('  ')
  return { yours: order(given), correct: order(correctAnswer.arrange_item_ids) }
}

export default function PracticeResults({ questions, result, answers, onAgain, onBack }) {
  const pending = result.pending ?? 0
  const marked = result.total - pending
  const pct = marked ? Math.round((result.score / marked) * 100) : 0
  const byQuestion = Object.fromEntries(result.results.map(r => [r.exercise, r]))

  return (
    <section className="pr-wrap">
      <div className="pr-summary">
        <div className={`pr-score ${gradeClass(pct)}`}>
          <span className="pr-score-num">{result.score}</span>
          <span className="pr-score-total">/ {marked}</span>
        </div>
        <div>
          <p className="pr-headline">{pct >= 50 ? 'Nice work' : 'Keep practising'}</p>
          <p className="pr-sub">
            {pending > 0
              ? `${pct}% of the automatically marked questions. ${pending} question${pending === 1 ? '' : 's'} awaiting your trainer, and your final score appears in your progress history once corrected.`
              : `${pct}% correct. This practice run is saved in your progress history.`}
          </p>
        </div>
      </div>

      <ol className="pr-list">
        {questions.map(q => {
          const r = byQuestion[q.id]
          if (!r) return null
          const { yours, correct } = answerText(q, answers[q.id], r.correct_answer)
          return (
            <li key={q.id} className={`pr-item ${r.correct === null ? 'pr-item--pending' : r.correct ? 'pr-item--right' : 'pr-item--wrong'}`}>
              <div className="pr-item-head">
                <span className="pr-badge">{r.correct === null ? 'Awaiting trainer' : r.correct ? 'Correct' : 'Incorrect'}</span>
                <span className="pr-from">{q.test_title}</span>
              </div>
              <RichContent className="pr-q" html={q.text} />
              <p className="pr-line"><span className="pr-label">Your answer</span> {yours || '—'}</p>
              {r.correct === false && <p className="pr-line"><span className="pr-label">Correct answer</span> {correct || '—'}</p>}
            </li>
          )
        })}
      </ol>

      <div className="pr-actions">
        <button className="pp-btn" onClick={onBack}>Back to courses</button>
        <button className="pp-btn pp-btn--primary" onClick={onAgain}>Practice again</button>
      </div>
    </section>
  )
}
