import { useEffect, useRef, useState } from 'react'
import RichTextEditor from '../../shared/RichTextEditor'
import DocumentSection from './DocumentSection'
import { onActiveHotspot, setActiveHotspot } from './hotspotEditorBus'
import { createImageHotspotDocument, deleteImageHotspotDocument } from '../../../api/modules'

/** The annotated-image node currently selected in the editor, or null. */
function useSelectedAnnotatedImage(editor) {
  const [info, setInfo] = useState(null)
  useEffect(() => {
    if (!editor) return
    const read = () => {
      const sel = editor.state.selection
      const node = sel.node?.type.name === 'annotatedImage' ? sel.node : null
      setInfo(prev => {
        if (!node) return prev ? null : prev
        return prev && prev.node === node && prev.pos === sel.from ? prev : { node, pos: sel.from }
      })
    }
    read()
    editor.on('transaction', read)
    return () => editor.off('transaction', read)
  }, [editor])
  return info
}

/**
 * Drawer section for the image hotspots of the selected "hotspot image":
 * list, title, rich description and attachments of each hotspot.
 */
export default function ImageHotspotSection({
  editor, moduleId, panelId, documents, onDocumentsChange, departmentId, isAdmin,
}) {
  const info = useSelectedAnnotatedImage(editor)
  const [activeId, setActiveId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const infoRef = useRef(info)
  infoRef.current = info

  useEffect(() => onActiveHotspot(setActiveId), [])

  if (!info) return null
  const hotspots = info.node.attrs.hotspots ?? []
  const active = hotspots.find(h => h.id === activeId) ?? hotspots[0] ?? null

  function updateHotspots(fn) {
    const { node, pos } = infoRef.current
    editor.chain().command(({ tr }) => {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, hotspots: fn(node.attrs.hotspots ?? []) })
      return true
    }).run()
  }
  const patch = (id, changes) => updateHotspots(list => list.map(h => (h.id === id ? { ...h, ...changes } : h)))

  async function handleUpload(fileData) {
    setUploading(true)
    try {
      const res = await createImageHotspotDocument(moduleId, panelId, active.id, fileData)
      onDocumentsChange(panelId, active.id, docs => [...docs, res.data])
    } finally {
      setUploading(false)
    }
  }
  async function handleDelete(docId) {
    await deleteImageHotspotDocument(moduleId, panelId, active.id, docId)
    onDocumentsChange(panelId, active.id, docs => docs.filter(d => d.id !== docId))
  }

  return (
    <div className="lpe-field ihs-section">
      <label className="lpe-label">Image hotspots</label>

      {hotspots.length === 0 ? (
        <p className="doc-empty">No hotspots yet. Use “+ Add hotspot” above the image, then click where it should go.</p>
      ) : (
        <>
          <div className="ihs-list">
            {hotspots.map((h, i) => (
              <button
                key={h.id}
                type="button"
                className={`ihs-item${active?.id === h.id ? ' ihs-item--active' : ''}`}
                onClick={() => setActiveHotspot(h.id)}
              >
                <span className="ihs-num">{i + 1}</span>
                <span className="ihs-name">{h.title || (h.type === 'polygon' ? 'Untitled area' : 'Untitled hotspot')}</span>
                {h.type === 'polygon' && <span className="ihs-kind">Area</span>}
              </button>
            ))}
          </div>

          {active && (
            <div className="ihs-editor" key={`${info.pos}:${active.id}`}>
              <label className="lpe-label">Hotspot title</label>
              <input
                className="lpe-input"
                value={active.title ?? ''}
                onChange={e => patch(active.id, { title: e.target.value })}
                placeholder="e.g. Fuel valve"
              />
              <label className="lpe-label">Description</label>
              <RichTextEditor
                value={active.description ?? ''}
                onChange={html => patch(active.id, { description: html })}
                departmentId={departmentId}
                placeholder="What should the student learn here?"
              />
              <DocumentSection
                documents={documents?.[active.id] ?? documents?.[String(active.id)] ?? []}
                onUpload={handleUpload}
                onDelete={handleDelete}
                uploading={uploading}
                isAdmin={isAdmin}
                departmentId={departmentId}
              />
              <button
                type="button"
                className="lpe-btn-ghost ihs-remove"
                onClick={() => updateHotspots(list => list.filter(h => h.id !== active.id))}
              >
                Remove this hotspot
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
