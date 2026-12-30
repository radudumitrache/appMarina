import { useState, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import NavBar         from '../../components/admin/NavBar'
import TestSidebar    from '../../components/trainer/test-builder/TestSidebar'
import TestEditorMain from '../../components/trainer/test-builder/TestEditorMain'
import PoolSidebar    from '../../components/trainer/test-builder/PoolSidebar'
import SidebarModeToggle from '../../components/trainer/test-builder/SidebarModeToggle'
import PoolSettings   from '../../components/admin/tests/PoolSettings'
import {
  getTests, createTest, updateTest, publishTest, getTest,
  createTestPanel, deleteTest,
} from '../../api/tests'
import { getDepartments } from '../../api/departments'
import { getPools, createPool, updatePool, deletePool } from '../../api/pools'
import { getCourses, addCourseModule, removeCourseModule } from '../../api/modules'
import { getOrganisations } from '../../api/organisations'
import { useAuth } from '../../auth/AuthContext'
import '../css/trainer/TestBuilder.css'

export default function AdminTestBuilder() {
  const { user } = useAuth()
  const { state: locationState } = useLocation()
  const [tests,         setTests]         = useState([])
  const [mode,          setMode]          = useState('tests')   // 'tests' | 'pools'
  const [pools,         setPools]         = useState([])
  const [departments,   setDepartments]   = useState([])
  const [allCourses,    setAllCourses]    = useState([])
  const [organisations, setOrganisations] = useState([])
  const [selectedId,    setSelectedId]    = useState(null)
  const [testDetail,    setTestDetail]    = useState(null)
  const [loading,       setLoading]       = useState(true)
  const [saving,        setSaving]        = useState(false)

  const [expandedPanelId, setExpandedPanelId] = useState(null)
  const [addingPanel,     setAddingPanel]     = useState(false)
  const [newPanelType,    setNewPanelType]    = useState('exercise')
  const [newPanelTitle,   setNewPanelTitle]   = useState('')
  const [sidebarOpen,     setSidebarOpen]     = useState(false)
  const [toast,           setToast]           = useState(false)

  // on mobile, auto-open the sidebar when no test is selected
  useEffect(() => {
    if (!selectedId && window.innerWidth <= 768) setSidebarOpen(true)
  }, [selectedId])

  useEffect(() => {
    const t = setTimeout(() => {
      setToast(true)
      setTimeout(() => setToast(false), 6000)
    }, 400)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    Promise.all([getTests({}), getDepartments(), getCourses(), getPools().catch(() => ({ data: [] }))])
      .then(([testsRes, classesRes, coursesRes, poolsRes]) => {
        setTests(testsRes.data)
        setPools(poolsRes.data)
        setDepartments(classesRes.data)
        setAllCourses(coursesRes.data ?? [])
        if (locationState?.openTestId) {
          setSelectedId(locationState.openTestId)
        }
      })
      .finally(() => setLoading(false))
    if (user?.is_staff) {
      getOrganisations().then(({ data }) => setOrganisations(data)).catch(() => {})
    }
  }, [])

  const loadDetail = useCallback((id) => {
    if (!id) return
    getTest(id).then(res => setTestDetail(res.data))
  }, [])

  useEffect(() => {
    setExpandedPanelId(null)
    loadDetail(selectedId)
  }, [selectedId, loadDetail])

  // a pool opened by id (e.g. from a link) switches the sidebar to the pools list
  useEffect(() => {
    if (testDetail?.is_practice_pool && mode !== 'pools') setMode('pools')
  }, [testDetail])

  const refreshPools = useCallback(() => {
    getPools().then(res => setPools(res.data)).catch(() => {})
  }, [])

  function handleModeChange(next) {
    if (next === mode) return
    setMode(next)
    setSelectedId(null)
    setTestDetail(null)
    setAddingPanel(false)
  }

  async function handleNewPool() {
    setSaving(true)
    try {
      const { data } = await createPool({ title: 'Untitled pool' })
      setPools(prev => [data, ...prev])
      setSelectedId(data.id)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeletePool(id) {
    await deletePool(id)
    setPools(prev => prev.filter(p => p.id !== id))
    if (selectedId === id) {
      setSelectedId(null)
      setTestDetail(null)
    }
  }

  async function handleUpdatePool(patch) {
    const { data } = await updatePool(selectedId, patch)
    setPools(prev => prev.map(p => (p.id === data.id ? data : p)))
    setTestDetail(prev => (prev
      ? { ...prev, title: data.title, practice_course: data.course_id, practice_question_count: data.question_count }
      : prev))
  }

  useEffect(() => {
    function onFocus() { if (selectedId) loadDetail(selectedId) }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [selectedId, loadDetail])

  function handleSelectTest(id) {
    setSelectedId(id)
    setAddingPanel(false)
    setNewPanelTitle('')
  }

  async function handleNewTest() {
    setSaving(true)
    try {
      const res = await createTest({ title: 'Untitled Test', time_limit_minutes: 30 })
      const t = res.data
      setTests(prev => [t, ...prev])
      setSelectedId(t.id)
    } finally {
      setSaving(false)
    }
  }

  async function handleTitleBlur(newTitle) {
    if (!testDetail || newTitle === testDetail.title) return
    setSaving(true)
    try {
      await updateTest(selectedId, { title: newTitle })
      setTestDetail(prev => ({ ...prev, title: newTitle }))
      setTests(prev => prev.map(t => t.id === selectedId ? { ...t, title: newTitle } : t))
      setPools(prev => prev.map(p => p.id === selectedId ? { ...p, title: newTitle } : p))
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus() {
    setSaving(true)
    try {
      const res = await publishTest(selectedId)
      const newStatus = res.data.status
      setTestDetail(prev => ({ ...prev, status: newStatus }))
      setTests(prev => prev.map(t => t.id === selectedId ? { ...t, status: newStatus } : t))
    } finally {
      setSaving(false)
    }
  }

  async function handleMetaUpdate(patch) {
    setTestDetail(prev => ({ ...prev, ...patch }))
    setSaving(true)
    try {
      const res = await updateTest(selectedId, patch)
      setTestDetail(prev => ({ ...prev, ...res.data }))
    } catch {
      loadDetail(selectedId)
    } finally {
      setSaving(false)
    }
  }

  async function handleCourseUpdate(newCourseIds) {
    const current = testDetail?.courses ?? []
    const currentIds = current.map(c => c.course_id)
    const toAdd    = newCourseIds.filter(id => !currentIds.includes(id))
    const toRemove = current.filter(c => !newCourseIds.includes(c.course_id))
    try {
      await Promise.all([
        ...toAdd.map(courseId => addCourseModule(courseId, { test: selectedId })),
        ...toRemove.map(entry => removeCourseModule(entry.course_id, entry.id)),
      ])
      loadDetail(selectedId)
    } catch {}
  }

  async function handleDeleteTest(id) {
    await deleteTest(id)
    setTests(prev => prev.filter(t => t.id !== id))
    if (selectedId === id) {
      setSelectedId(null)
      setTestDetail(null)
    }
  }

  async function handleAddPanel() {
    if (!newPanelTitle.trim()) return
    setSaving(true)
    try {
      await createTestPanel(selectedId, {
        type:  newPanelType,
        title: newPanelTitle.trim(),
        order: testDetail.panels?.length ?? 0,
      })
      setAddingPanel(false)
      setNewPanelTitle('')
      loadDetail(selectedId)
    } finally {
      setSaving(false)
    }
  }

  const panels   = testDetail?.panels ?? []
  const currentPool = pools.find(p => p.id === selectedId)
  const hasClass = Boolean(testDetail?.departments?.length)

  return (
    <div className="tb-page">
      <div className="tb-layout">
        <NavBar />

        <div className="tb-body">
          {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
          <button className="sidebar-toggle-btn" onClick={() => setSidebarOpen(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
            Tests
          </button>
          {mode === 'pools' ? (
            <PoolSidebar
              pools={pools}
              selectedId={selectedId}
              onSelect={(id) => { handleSelectTest(id); setSidebarOpen(false) }}
              onNew={handleNewPool}
              onDelete={handleDeletePool}
              loading={loading}
              className={sidebarOpen ? 'sidebar--open' : ''}
              modeToggle={<SidebarModeToggle mode={mode} onChange={handleModeChange} />}
            />
          ) : (
            <TestSidebar
              tests={tests}
              selectedId={selectedId}
              onSelect={(id) => { handleSelectTest(id); setSidebarOpen(false) }}
              onNew={handleNewTest}
              onDelete={handleDeleteTest}
              loading={loading}
              className={sidebarOpen ? 'sidebar--open' : ''}
              warnNoDept
              modeToggle={<SidebarModeToggle mode={mode} onChange={handleModeChange} />}
            />
          )}

          {selectedId && testDetail ? (
            <TestEditorMain
              testDetail={testDetail}
              selectedId={selectedId}
              panels={panels}
              hasClass={hasClass}
              classes={departments}
              allCourses={allCourses}
              onCourseUpdate={handleCourseUpdate}
              organisations={organisations}
              expandedPanelId={expandedPanelId}
              saving={saving}
              addingPanel={addingPanel}
              newPanelType={newPanelType}
              newPanelTitle={newPanelTitle}
              onTitleBlur={handleTitleBlur}
              onToggleStatus={handleToggleStatus}
              onMetaUpdate={handleMetaUpdate}
              onExpand={id => setExpandedPanelId(prev => prev === id ? null : id)}
              onReload={() => loadDetail(selectedId)}
              onStartAdd={() => setAddingPanel(true)}
              onCancelAdd={() => { setAddingPanel(false); setNewPanelTitle('') }}
              onTypeChange={setNewPanelType}
              onTitleChange={setNewPanelTitle}
              onAddPanel={handleAddPanel}
              vrBasePath="/admin/tests"
              allowPublic
              onPoolChange={refreshPools}
              poolSlot={currentPool ? (
                <PoolSettings
                  key={currentPool.id}
                  pool={currentPool}
                  courses={allCourses}
                  takenCourseIds={pools.filter(p => p.id !== currentPool.id && p.course_id).map(p => p.course_id)}
                  onUpdate={handleUpdatePool}
                />
              ) : null}
            />
          ) : selectedId && !testDetail ? (
            <main className="tb-main tb-main--empty">
              <span>Loading…</span>
            </main>
          ) : (
            <main className="tb-main tb-main--empty">
              <span>{mode === 'pools' ? 'Select a question pool to edit, or create a new one' : 'Select a test to edit'}</span>
            </main>
          )}
        </div>
      </div>
      {toast && mode === 'tests' && (
        <div className="tb-toast tb-toast--warn" role="alert">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Careful — tests with no department selected cannot be seen by crew members
          <button className="tb-toast-close" onClick={() => setToast(false)} aria-label="Dismiss">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
