import { createContext, useContext } from 'react'
import { isPolygon } from './hotspotGeometry'

/**
 * Data the hotspot images inside a text panel need but can't carry in the HTML:
 *   documents  – { [hotspotId]: [attachment, ...] } from panel.image_hotspot_documents
 *   visited    – Set of hotspot ids the student already opened (null = not tracked)
 *   onVisit    – (hotspotId) => void, records that a hotspot was opened (null = not tracked)
 * With no provider the images still work, just without attachments or tracking.
 */
const HotspotContext = createContext({ documents: {}, visited: null, onVisit: null })

export const HotspotProvider = HotspotContext.Provider
export const useHotspotContext = () => useContext(HotspotContext)

/** Parse the data-hotspots attribute value; never throws. */
export function parseHotspots(raw) {
  if (!raw) return []
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list)
      ? list.filter(h => h && Number.isFinite(Number(h.id)) && (h.type !== 'polygon' || isPolygon(h)))
      : []
  } catch {
    return []
  }
}

/** Hotspot ids found in a panel body (for the "x / y explored" counter). */
export function hotspotIdsInHtml(html) {
  if (!html || !html.includes('data-hotspots')) return []
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const ids = []
  doc.querySelectorAll('[data-annotated-image]').forEach(el => {
    parseHotspots(el.getAttribute('data-hotspots')).forEach(h => ids.push(Number(h.id)))
  })
  return ids
}
