// Helpers shared by the annotated-image node view and the drawer section.

const activeListeners = new Set()

/** Which hotspot is being edited (set by clicking a pin, read by the drawer). */
export function setActiveHotspot(id) {
  activeListeners.forEach(fn => fn(id))
}
export function onActiveHotspot(fn) {
  activeListeners.add(fn)
  return () => activeListeners.delete(fn)
}

/** Next free hotspot id for the panel: above every id in the doc and every attachment key. */
export function nextHotspotId(editor, documents = {}) {
  let max = 0
  editor.state.doc.descendants(node => {
    if (node.type.name === 'annotatedImage') {
      for (const h of node.attrs.hotspots ?? []) max = Math.max(max, Number(h.id) || 0)
    }
  })
  for (const key of Object.keys(documents ?? {})) max = Math.max(max, Number(key) || 0)
  return max + 1
}
