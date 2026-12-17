// Geometry helpers for hotspots on an image. All coordinates are percentages (0-100) of the image.

export const clampPct = v => Math.min(100, Math.max(0, v))
export const round1 = v => Math.round(v * 10) / 10

export const isPolygon = h => h?.type === 'polygon' && Array.isArray(h.points) && h.points.length >= 3

/** Marker position for a polygon: the average of its vertices. */
export function centroid(points) {
  const n = points.length || 1
  return {
    x: round1(points.reduce((s, p) => s + p.x, 0) / n),
    y: round1(points.reduce((s, p) => s + p.y, 0) / n),
  }
}

/** "x,y x,y ..." for an SVG polygon/polyline `points` attribute. */
export const pointsToSvg = points => points.map(p => `${p.x},${p.y}`).join(' ')

/** Rebuild a polygon hotspot from new points, keeping x/y (the marker) in sync. */
export const withPoints = (h, points) => ({ ...h, type: 'polygon', points, ...centroid(points) })
