import { useEffect, useRef, useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import AnnotatedImage from '../../shared/AnnotatedImage'
import { useHotspotContext } from '../../shared/HotspotContext'
import { resolveMediaUrl } from '../../../utils/resolveMediaSrc'
import { clampPct, round1, isPolygon, pointsToSvg, withPoints } from '../../shared/hotspotGeometry'
import { setActiveHotspot, nextHotspotId, onActiveHotspot } from './hotspotEditorBus'
import '../../css/shared/AnnotatedImage.css'

export default function AnnotatedImageNodeView({ node, editor, getPos, selected, updateAttributes }) {
  const { mediaId, alt, hotspots = [] } = node.attrs
  const { documents } = useHotspotContext()

  const [editable, setEditable] = useState(editor.isEditable)
  useEffect(() => {
    const sync = () => setEditable(editor.isEditable)
    editor.on('update', sync)
    editor.on('transaction', sync)
    return () => { editor.off('update', sync); editor.off('transaction', sync) }
  }, [editor])

  // Read-only: behave exactly like it does for students.
  if (!editable) {
    return (
      <NodeViewWrapper className="ai-node" contentEditable={false}>
        <AnnotatedImage mediaId={mediaId} alt={alt} hotspots={hotspots} />
      </NodeViewWrapper>
    )
  }
  return (
    <EditableView
      mediaId={mediaId} alt={alt} hotspots={hotspots} documents={documents}
      editor={editor} getPos={getPos} selected={selected} updateAttributes={updateAttributes}
    />
  )
}

function EditableView({ mediaId, alt, hotspots, documents, editor, getPos, selected, updateAttributes }) {
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState(null)          // null | 'pin' | 'area'
  const [draft, setDraft] = useState([])          // vertices of the area being drawn
  const [activeId, setActiveId] = useState(null)
  const imgRef = useRef(null)
  const hotspotsRef = useRef(hotspots)
  hotspotsRef.current = hotspots
  const drag = useRef(null)

  useEffect(() => onActiveHotspot(setActiveId), [])

  useEffect(() => {
    if (!mediaId) return
    let cancelled = false
    setFailed(false)
    resolveMediaUrl(mediaId)
      .then(u => { if (!cancelled) setUrl(u) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [mediaId])

  const stopDrawing = () => { setMode(null); setDraft([]) }

  // Escape cancels placing / drawing
  useEffect(() => {
    if (!mode) return
    const onKey = e => { if (e.key === 'Escape') stopDrawing() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode])

  const selectNode = () => {
    const pos = getPos()
    if (typeof pos === 'number') editor.commands.setNodeSelection(pos)
  }

  const pointToPercent = e => {
    const rect = imgRef.current.getBoundingClientRect()
    return {
      x: round1(clampPct(((e.clientX - rect.left) / rect.width) * 100)),
      y: round1(clampPct(((e.clientY - rect.top) / rect.height) * 100)),
    }
  }

  const addHotspot = h => {
    updateAttributes({ hotspots: [...hotspotsRef.current, h] })
    stopDrawing()
    selectNode()
    setActiveHotspot(h.id)
  }

  const finishArea = points => {
    if (points.length < 3) return
    addHotspot(withPoints({ id: nextHotspotId(editor, documents), title: '', description: '' }, points))
  }

  const onStageClick = e => {
    if (!mode || e.target !== imgRef.current) return
    const p = pointToPercent(e)
    if (mode === 'pin') {
      addHotspot({ id: nextHotspotId(editor, documents), ...p, title: '', description: '' })
    } else {
      setDraft(d => [...d, p])
    }
  }

  const replaceHotspot = (id, fn) =>
    updateAttributes({ hotspots: hotspotsRef.current.map(h => (h.id === id ? fn(h) : h)) })

  // Dragging: a pin, a polygon's marker (moves the whole shape) or one polygon vertex.
  const startDrag = (e, h, vertex = null) => {
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: h.id, vertex, startX: e.clientX, startY: e.clientY, moved: false, last: pointToPercent(e) }
    selectNode()
    setActiveHotspot(h.id)
  }
  const onDragMove = e => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return
    d.moved = true
    const p = pointToPercent(e)
    replaceHotspot(d.id, h => {
      if (!isPolygon(h)) return { ...h, ...p }
      if (d.vertex != null) return withPoints(h, h.points.map((pt, i) => (i === d.vertex ? p : pt)))
      // move the whole shape, without letting any vertex leave the image
      const xs = h.points.map(pt => pt.x), ys = h.points.map(pt => pt.y)
      const dx = Math.min(Math.max(p.x - d.last.x, -Math.min(...xs)), 100 - Math.max(...xs))
      const dy = Math.min(Math.max(p.y - d.last.y, -Math.min(...ys)), 100 - Math.max(...ys))
      d.last = { x: d.last.x + dx, y: d.last.y + dy }
      return withPoints(h, h.points.map(pt => ({ x: round1(pt.x + dx), y: round1(pt.y + dy) })))
    })
  }
  const endDrag = e => {
    drag.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  if (failed) return <NodeViewWrapper contentEditable={false}><span className="rte-media-placeholder">Image unavailable</span></NodeViewWrapper>

  const activeArea = selected ? hotspots.find(h => h.id === activeId && isPolygon(h)) : null
  const toggleMode = m => { selectNode(); if (mode === m) stopDrawing(); else { setDraft([]); setMode(m) } }
  const hint =
    mode === 'pin' ? 'Click on the image to place the hotspot.'
    : mode === 'area' ? (draft.length < 3 ? 'Click to add corners (at least 3).' : 'Keep clicking, or click the first corner / Finish to close the area.')
    : 'Drag pins and corners to move them, click one to edit it.'

  return (
    <NodeViewWrapper className={`ai-node${selected ? ' ai-node--selected' : ''}`} contentEditable={false}>
      <div className="ai-edit-bar">
        <button type="button" className={`ai-edit-btn${mode === 'pin' ? ' ai-edit-btn--on' : ''}`}
          onMouseDown={e => e.preventDefault()} onClick={() => toggleMode('pin')}>
          {mode === 'pin' ? 'Cancel' : '+ Add hotspot'}
        </button>
        <button type="button" className={`ai-edit-btn${mode === 'area' ? ' ai-edit-btn--on' : ''}`}
          onMouseDown={e => e.preventDefault()} onClick={() => toggleMode('area')}>
          {mode === 'area' ? 'Cancel area' : '+ Add area'}
        </button>
        {mode === 'area' && (
          <>
            <button type="button" className="ai-edit-btn" disabled={draft.length === 0}
              onMouseDown={e => e.preventDefault()} onClick={() => setDraft(d => d.slice(0, -1))}>Undo</button>
            <button type="button" className="ai-edit-btn" disabled={draft.length < 3}
              onMouseDown={e => e.preventDefault()} onClick={() => finishArea(draft)}>Finish</button>
          </>
        )}
        <span className="ai-edit-hint">{hint}</span>
      </div>

      <span className={`ai-stage${mode === 'pin' ? ' ai-stage--placing' : ''}${mode === 'area' ? ' ai-stage--drawing' : ''}`} onClick={onStageClick}>
        {url ? <img ref={imgRef} className="ai-img" src={url} alt={alt || ''} draggable={false} /> : <span className="rte-media-placeholder">Loading image…</span>}

        {url && hotspots.some(isPolygon) && (
          <svg className="ai-areas" viewBox="0 0 100 100" preserveAspectRatio="none">
            {hotspots.map(h => isPolygon(h) && (
              <polygon
                key={h.id}
                className={`ai-area${activeArea?.id === h.id ? ' ai-area--active' : ''}`}
                points={pointsToSvg(h.points)}
                style={mode ? { pointerEvents: 'none' } : undefined}
                onPointerDown={e => { e.stopPropagation(); selectNode(); setActiveHotspot(h.id) }}
              />
            ))}
          </svg>
        )}

        {url && mode === 'area' && draft.length > 0 && (
          <>
            <svg className="ai-draft" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon className="ai-draft-line" points={pointsToSvg(draft)} />
            </svg>
            {draft.map((p, i) => (
              <button key={i} type="button" className={`ai-vertex${i === 0 ? ' ai-vertex--first' : ''}`}
                style={{ left: `${p.x}%`, top: `${p.y}%`, pointerEvents: i === 0 && draft.length >= 3 ? 'auto' : 'none' }}
                onClick={e => { e.stopPropagation(); if (i === 0) finishArea(draft) }}
                aria-label={i === 0 ? 'Close the area' : `Corner ${i + 1}`} />
            ))}
          </>
        )}

        {url && hotspots.map((h, i) => (
          <button
            key={h.id}
            type="button"
            className={`ai-pin ai-pin--editable${activeId === h.id && selected ? ' ai-pin--active' : ''}`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            onPointerDown={e => startDrag(e, h)}
            onPointerMove={onDragMove}
            onPointerUp={endDrag}
            aria-label={h.title || `Hotspot ${i + 1}`}
            title={h.title || undefined}
          >
            {i + 1}
          </button>
        ))}

        {url && !mode && activeArea && activeArea.points.map((p, i) => (
          <button
            key={i}
            type="button"
            className="ai-vertex"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onPointerDown={e => startDrag(e, activeArea, i)}
            onPointerMove={onDragMove}
            onPointerUp={endDrag}
            aria-label={`Corner ${i + 1}`}
          />
        ))}
      </span>
    </NodeViewWrapper>
  )
}
