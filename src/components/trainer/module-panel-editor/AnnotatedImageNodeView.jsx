import { useEffect, useRef, useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import AnnotatedImage from '../../shared/AnnotatedImage'
import { useHotspotContext } from '../../shared/HotspotContext'
import { resolveMediaUrl } from '../../../utils/resolveMediaSrc'
import { setActiveHotspot, nextHotspotId, onActiveHotspot } from './hotspotEditorBus'
import '../../css/shared/AnnotatedImage.css'

const clamp = v => Math.min(100, Math.max(0, v))
const round1 = v => Math.round(v * 10) / 10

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
  const [placing, setPlacing] = useState(false)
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

  const selectNode = () => {
    const pos = getPos()
    if (typeof pos === 'number') editor.commands.setNodeSelection(pos)
  }

  const pointToPercent = e => {
    const rect = imgRef.current.getBoundingClientRect()
    return {
      x: round1(clamp(((e.clientX - rect.left) / rect.width) * 100)),
      y: round1(clamp(((e.clientY - rect.top) / rect.height) * 100)),
    }
  }

  const onStageClick = e => {
    if (!placing || e.target !== imgRef.current) return
    const id = nextHotspotId(editor, documents)
    updateAttributes({ hotspots: [...hotspotsRef.current, { id, ...pointToPercent(e), title: '', description: '' }] })
    setPlacing(false)
    selectNode()
    setActiveHotspot(id)
  }

  const onPinDown = (e, h) => {
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: h.id, startX: e.clientX, startY: e.clientY, moved: false }
    selectNode()
    setActiveHotspot(h.id)
  }
  const onPinMove = e => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return
    d.moved = true
    const p = pointToPercent(e)
    updateAttributes({ hotspots: hotspotsRef.current.map(h => (h.id === d.id ? { ...h, ...p } : h)) })
  }
  const onPinUp = e => {
    drag.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  if (failed) return <NodeViewWrapper contentEditable={false}><span className="rte-media-placeholder">Image unavailable</span></NodeViewWrapper>

  return (
    <NodeViewWrapper className={`ai-node${selected ? ' ai-node--selected' : ''}`} contentEditable={false}>
      <div className="ai-edit-bar">
        <button
          type="button"
          className={`ai-edit-btn${placing ? ' ai-edit-btn--on' : ''}`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => { selectNode(); setPlacing(p => !p) }}
        >
          {placing ? 'Cancel' : '+ Add hotspot'}
        </button>
        <span className="ai-edit-hint">
          {placing ? 'Click on the image to place the hotspot.' : 'Drag pins to move them, click one to edit it.'}
        </span>
      </div>
      <span className={`ai-stage${placing ? ' ai-stage--placing' : ''}`} onClick={onStageClick}>
        {url ? <img ref={imgRef} className="ai-img" src={url} alt={alt || ''} draggable={false} /> : <span className="rte-media-placeholder">Loading image…</span>}
        {url && hotspots.map((h, i) => (
          <button
            key={h.id}
            type="button"
            className={`ai-pin ai-pin--editable${activeId === h.id && selected ? ' ai-pin--active' : ''}`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            onPointerDown={e => onPinDown(e, h)}
            onPointerMove={onPinMove}
            onPointerUp={onPinUp}
            aria-label={h.title || `Hotspot ${i + 1}`}
            title={h.title || undefined}
          >
            {i + 1}
          </button>
        ))}
      </span>
    </NodeViewWrapper>
  )
}
