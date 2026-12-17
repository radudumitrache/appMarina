import { useEffect, useState } from 'react'
import { resolveMediaUrl } from '../../utils/resolveMediaSrc'
import AnchorPopup from './AnchorPopup'
import { useHotspotContext } from './HotspotContext'
import { isPolygon, pointsToSvg } from './hotspotGeometry'
import '../css/shared/AnnotatedImage.css'

/**
 * An image with numbered pins. Clicking a pin opens the hotspot window
 * (same one VR hotspots use) and reports the visit through HotspotContext.
 */
export default function AnnotatedImage({ mediaId, src, alt, hotspots }) {
  const { documents, visited, onVisit } = useHotspotContext()
  const [url, setUrl] = useState(mediaId ? null : src ?? null)
  const [failed, setFailed] = useState(false)
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    if (!mediaId) return
    let cancelled = false
    setFailed(false)
    resolveMediaUrl(mediaId)
      .then(u => { if (!cancelled) setUrl(u) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [mediaId])

  const open = hotspots.find(h => Number(h.id) === openId)

  function openHotspot(h) {
    setOpenId(Number(h.id))
    onVisit?.(Number(h.id))
  }

  if (failed) return <span className="rte-media-placeholder">Image unavailable</span>
  if (!url) return <span className="rte-media-placeholder">Loading image…</span>

  return (
    <span className="ai-stage">
      <img className="ai-img" src={url} alt={alt || ''} />
      {hotspots.some(isPolygon) && (
        <svg className="ai-areas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden={false}>
          {hotspots.map((h, i) => isPolygon(h) && (
            <polygon
              key={h.id}
              className={`ai-area${visited?.has(Number(h.id)) ? ' ai-area--visited' : ''}`}
              points={pointsToSvg(h.points)}
              tabIndex={0}
              role="button"
              aria-label={h.title || `Area ${i + 1}`}
              onClick={() => openHotspot(h)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHotspot(h) } }}
            />
          ))}
        </svg>
      )}
      {hotspots.map((h, i) => {
        const seen = visited?.has(Number(h.id))
        return (
          <button
            key={h.id}
            type="button"
            className={`ai-pin${seen ? ' ai-pin--visited' : ''}`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            onClick={() => openHotspot(h)}
            aria-label={h.title || `Hotspot ${i + 1}`}
            title={h.title || undefined}
          >
            {seen ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (i + 1)}
          </button>
        )
      })}
      {open && (
        <AnchorPopup
          anchor={{
            title: open.title || 'Hotspot',
            description: open.description || '',
            documents: documents?.[open.id] ?? documents?.[String(open.id)] ?? [],
          }}
          onClose={() => setOpenId(null)}
        />
      )}
    </span>
  )
}
