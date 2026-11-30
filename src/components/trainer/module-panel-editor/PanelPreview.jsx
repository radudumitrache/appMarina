import { useMemo, useState } from 'react'
import { EditorContent } from '@tiptap/react'
import VRViewer from '../../shared/VRViewer'
import VRAnchorPanel from '../../shared/VRAnchorPanel'
import HotspotDialog from '../../shared/HotspotDialog'
import RichContent from '../../shared/RichContent'
import { resolveSceneUrl } from '../../shared/VRSceneRenderer'
import Video360Viewer from '../../shared/Video360Viewer'

function Video360PreviewCard({ videoUrl, title, drawerWidth }) {
  const [viewerOpen, setViewerOpen] = useState(false)
  return (
    <div className="lpe-preview-360vid" style={{ right: drawerWidth || 0 }}>
      <button
        className="lpe-preview-360vid-card"
        onClick={() => videoUrl && setViewerOpen(true)}
        disabled={!videoUrl}
        title={videoUrl ? 'Open 360° viewer' : 'No video selected'}
      >
        <div className="lpe-preview-360vid-icon-wrap">
          <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M2 12h20"/>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
          <div className="lpe-preview-360vid-play-ring">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          </div>
        </div>
        <span className="lpe-preview-360vid-label">
          {videoUrl ? title || '360° Video' : 'No video selected'}
        </span>
        <span className="lpe-preview-360vid-hint">
          {videoUrl ? 'Click to preview 360° video' : '360° Video Panel'}
        </span>
      </button>
      {viewerOpen && (
        <Video360Viewer src={videoUrl} onClose={() => setViewerOpen(false)} />
      )}
    </div>
  )
}

function posToLonLat(x, y, z) {
  const r = Math.sqrt(x * x + y * y + z * z)
  if (r === 0) return { lon: 0, lat: 0 }
  return {
    lat: Math.asin(y / r) * (180 / Math.PI),
    lon: Math.atan2(z, x) * (180 / Math.PI),
  }
}

export default function PanelPreview({
  panel, editor, editMode,
  showHtml, rawHtml, onRawHtmlChange, drawerWidth,
  placementMode, onSceneClick, pendingPlacement, pendingPolyPoints,
  activePolyPoints, activeTextAnchor, onAnchorClick, onEditModeAnchorClick, onCloseAnchorPanel,
  onAnchorDrag, onNavAnchorClick, onViewerReady, initialLon = 0, initialLat = 0,
}) {
  const sceneSrc = useMemo(() => {
    if (!panel?.vr_tour?.scene_url) return null
    return resolveSceneUrl(panel.vr_tour.scene_url)
  }, [panel])

  const hotspots = useMemo(() => {
    if (!panel?.vr_tour) return []
    const drag = editMode && onAnchorDrag ? (x, y, z) => onAnchorDrag(x, y, z) : undefined
    const text = (panel.vr_tour.text_anchors ?? []).map(a => {
      const { lon, lat } = posToLonLat(a.pos_x, a.pos_y, a.pos_z)
      return {
        id: `text-${a.id}`, lon, lat, label: a.title,
        className: 'vr-hotspot--anchor',
        show_title: a.show_title,
        title_size: a.title_size,
        title_text_color: a.title_text_color,
        onClick: editMode
          ? (e) => onEditModeAnchorClick(a, 'text', e.clientX, e.clientY)
          : () => onAnchorClick({ type: 'text', label: a.title, description: a.description, documents: a.documents ?? [] }),
        onDrag: drag,
      }
    })
    const nav = (panel.vr_tour.navigator_anchors ?? []).map(a => {
      const { lon, lat } = posToLonLat(a.pos_x, a.pos_y, a.pos_z)
      return {
        id: `nav-${a.id}`, lon, lat, label: a.title || '→',
        className: 'vr-hotspot--anchor vr-hotspot--nav',
        show_title: a.show_title,
        title_size: a.title_size,
        title_text_color: a.title_text_color,
        onClick: editMode
          ? (e) => onEditModeAnchorClick(a, 'nav', e.clientX, e.clientY)
          : onNavAnchorClick ? () => onNavAnchorClick(a) : null,
        onDrag: drag,
      }
    })
    const pending = pendingPlacement ? [{
      id: '__pending__', lon: pendingPlacement.lon, lat: pendingPlacement.lat,
      label: '', className: 'vr-hotspot--pending', onClick: null, onDrag: drag,
    }] : []
    const polyPts = (pendingPolyPoints ?? []).map((pt, i) => ({
      id: `__poly_pt_${i}__`, lon: pt.lon, lat: pt.lat,
      label: String(i + 1), className: 'vr-hotspot--poly-pt', onClick: null,
    }))
    // Polygon titles aren't drawn by the polygon mesh itself, so mirror text/nav
    // anchors here too — otherwise toggling "Show Title" for a polygon would be
    // invisible in this preview even though it works for the crew.
    const polyTitles = (panel.vr_tour.polygon_anchors ?? []).flatMap(pa => {
      if (!pa.points?.length || pa.show_title === false) return []
      const cx = pa.points.reduce((s, p) => s + p.x, 0) / pa.points.length
      const cy = pa.points.reduce((s, p) => s + p.y, 0) / pa.points.length
      const cz = pa.points.reduce((s, p) => s + p.z, 0) / pa.points.length
      const { lon, lat } = posToLonLat(cx, cy, cz)
      return [{
        id: `poly-title-${pa.id}`, lon, lat, label: pa.title,
        show_title: pa.show_title, title_size: pa.title_size, title_text_color: pa.title_text_color,
        onClick: null,
      }]
    })
    return [...text, ...nav, ...pending, ...polyPts, ...polyTitles, ...(activePolyPoints ?? [])]
  }, [panel, editMode, onAnchorClick, onEditModeAnchorClick, pendingPlacement, pendingPolyPoints, activePolyPoints])

  if (!panel) return null

  const polygonAnchors = useMemo(() =>
    (panel?.vr_tour?.polygon_anchors ?? []).map(pa => ({
      ...pa,
      onClick: editMode
        ? (_pa, clientX, clientY) => onEditModeAnchorClick(pa, 'poly', clientX ?? 0, clientY ?? 0)
        : () => onAnchorClick({ type: 'waypoint', label: pa.title, description: pa.content, status: 'active', category: 'Polygon Region', navigate: false, documents: pa.documents ?? [] }),
    }))
  , [panel, editMode, onAnchorClick, onEditModeAnchorClick])

  if (panel.type === 'video_360') {
    const videoUrl = panel.video_360?.media_file_url ?? null
    return <Video360PreviewCard videoUrl={videoUrl} title={panel.title} drawerWidth={drawerWidth} />
  }

  if (panel.type === 'vr_tour') {
    return (
      <div className="lpe-vr-wrap">
        <VRViewer src={sceneSrc} hotspots={hotspots} polygonAnchors={polygonAnchors} editMode={editMode} onSceneClick={placementMode ? onSceneClick : undefined} onSceneReady={onViewerReady ? ({ getCameraDir }) => onViewerReady(getCameraDir) : undefined} initialLon={initialLon} initialLat={initialLat} />
        <div className="lpe-vr-label"><span className="lpe-vr-tag">360°</span>{panel.title}</div>
        <div className="lpe-vr-hint">Drag to look around · Scroll to zoom</div>
        {activeTextAnchor && (
          <HotspotDialog label={activeTextAnchor.label} onClose={onCloseAnchorPanel}>
            <VRAnchorPanel anchor={activeTextAnchor} onClose={onCloseAnchorPanel} inDialog />
          </HotspotDialog>
        )}
      </div>
    )
  }

  if (showHtml) {
    return (
      <div className="lpe-text-wrap lpe-text-wrap--html" style={{ right: drawerWidth || 0 }}>
        <textarea
          className="lpe-html-code-view"
          value={rawHtml}
          onChange={e => onRawHtmlChange(e.target.value)}
          spellCheck={false}
          autoFocus
        />
      </div>
    )
  }

  return (
    <div className={`lpe-text-wrap${editMode ? ' lpe-text-wrap--editing' : ''}`} style={{ right: drawerWidth || 0 }}>
      <main className="lpe-text-main">
        <h1 className="lpe-text-heading">{panel.title}</h1>
        {editor
          ? <EditorContent editor={editor} />
          : <RichContent className="lpe-text-body" html={panel.text_content?.body} />
        }
      </main>
    </div>
  )
}
