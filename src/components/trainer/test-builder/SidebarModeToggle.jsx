import '../../css/trainer/test-builder/TestSidebar.css'

// Switch between the tests list and the question-pools list in the admin Tests page.
export default function SidebarModeToggle({ mode, onChange }) {
  return (
    <div className="tb-mode-toggle" role="tablist">
      <button
        role="tab"
        aria-selected={mode === 'tests'}
        className={`tb-mode-btn${mode === 'tests' ? ' tb-mode-btn--active' : ''}`}
        onClick={() => onChange('tests')}
      >
        Tests
      </button>
      <button
        role="tab"
        aria-selected={mode === 'pools'}
        className={`tb-mode-btn${mode === 'pools' ? ' tb-mode-btn--active' : ''}`}
        onClick={() => onChange('pools')}
      >
        Question pools
      </button>
    </div>
  )
}
