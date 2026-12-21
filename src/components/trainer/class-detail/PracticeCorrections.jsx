import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPracticeCorrections } from '../../../api/trainer'
import '../../css/trainer/class-detail/PracticeCorrections.css'

// Random tests from this department's question pool that contain questions waiting for the trainer.
export default function PracticeCorrections({ departmentId }) {
  const navigate = useNavigate()
  const [items, setItems] = useState([])

  useEffect(() => {
    getPracticeCorrections()
      .then(({ data }) => setItems((data ?? []).filter(i => String(i.department_id) === String(departmentId))))
      .catch(() => setItems([]))
  }, [departmentId])

  if (items.length === 0) return null

  return (
    <section className="pcr">
      <h3 className="pcr-title">Random tests to correct <span className="pcr-count">{items.length}</span></h3>
      <ul className="pcr-list">
        {items.map(i => (
          <li key={i.submission_id} className="pcr-row">
            <span className="pcr-name">{i.crew_name}</span>
            <span className="pcr-meta">
              {i.pending} of {i.total} to correct · {new Date(i.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            <button className="pcr-btn" onClick={() => navigate(`/trainer/submissions/${i.submission_id}`)}>Correct</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
