import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../../components/crew/NavBar'
import ModulesSkeleton from '../../components/crew/modules/ModulesSkeleton'
import ClassCoursesSection from '../../components/crew/modules/ClassCoursesSection'
import { getCourses } from '../../api/modules'
import { getDepartments } from '../../api/departments'
import '../css/crew/Modules.css'

export default function Modules() {
  const navigate = useNavigate()
  const [departments, setDepartments] = useState([])
  const [courses, setCourses]         = useState([])
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    Promise.all([getDepartments(), getCourses()])
      .then(([clsRes, crsRes]) => {
        setDepartments(clsRes.data ?? [])
        setCourses(crsRes.data ?? [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleModuleToggle(courseId, moduleId, newCompleted) {
    setCourses(prev => prev.map(c => c.id !== courseId ? c : {
      ...c,
      modules: c.modules.map(cl => cl.module !== moduleId ? cl : {
        ...cl,
        module_detail: { ...cl.module_detail, completed: newCompleted },
      }),
    }))
  }

  const courseGroups = departments
    .map(cls => ({ cls, items: courses.filter(c => c.department_ids?.includes(cls.id)) }))
    .filter(g => g.items.length > 0)

  return (
    <div className="modules-page">
      <div className="modules-layout">
        <NavBar />

        <main className="modules-main">
          {loading ? (
            <ModulesSkeleton />
          ) : (
            <>
              <div className="practice-banner">
                <div>
                  <span className="practice-banner-title">Practice test</span>
                  <span className="practice-banner-sub">10 random questions from your tests, marked instantly. Doesn't affect your grades.</span>
                </div>
                <button className="practice-banner-btn" onClick={() => navigate('/crew/practice')}>Start practice</button>
              </div>
              <ClassCoursesSection
                classes={departments}
                courseGroups={courseGroups}
                onModuleToggle={handleModuleToggle}
              />
            </>
          )}
        </main>
      </div>
    </div>
  )
}
