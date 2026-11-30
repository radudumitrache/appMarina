import { useEffect, useRef } from 'react'
import '../css/shared/HotspotDialog.css'

/**
 * HotspotDialog — centered window (about 75% of the screen) that shows the
 * content of a VR hotspot. Closes on Escape or on a click outside the window.
 */
export default function HotspotDialog({ label, onClose, children }) {
  // Only close when the press both starts and ends on the backdrop, so the tap
  // that opened the hotspot (or a text selection dragged outside) doesn't close it.
  const pressedOutside = useRef(false)

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="hsd-backdrop"
      onPointerDown={e => { pressedOutside.current = e.target === e.currentTarget }}
      onClick={e => { if (pressedOutside.current && e.target === e.currentTarget) onClose() }}
    >
      <div className="hsd-window" role="dialog" aria-modal="true" aria-label={label || 'Hotspot'}>
        {children}
      </div>
    </div>
  )
}
