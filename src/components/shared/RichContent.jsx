import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { resolveMediaUrl } from '../../utils/resolveMediaSrc'
import AnnotatedImage from './AnnotatedImage'
import { parseHotspots } from './HotspotContext'

/**
 * Renders trusted, author-produced rich-text HTML (from RichTextEditor) and
 * resolves any embedded media (data-media-id — see VideoExtension.js /
 * ImageExtension.js) to a fresh signed URL after mount. Use this in place of
 * a raw dangerouslySetInnerHTML wherever such content is displayed, so
 * embedded videos/images never go stale.
 *
 * <figure data-annotated-image> blocks (images with hotspots, see
 * AnnotatedImageExtension.js) are upgraded into real <AnnotatedImage>
 * components through portals.
 */
export default function RichContent({ html, className, as: Tag = 'div' }) {
  const ref = useRef(null)
  const [annotated, setAnnotated] = useState([])

  useEffect(() => {
    const root = ref.current
    if (!root) return
    let cancelled = false

    const figures = [...root.querySelectorAll('figure[data-annotated-image]')]
    figures.forEach(fig => { fig.textContent = '' })   // drop the plain-<img> fallback
    setAnnotated(figures.map(fig => ({
      el: fig,
      mediaId: fig.getAttribute('data-media-ref'),
      alt: fig.getAttribute('data-alt') || '',
      hotspots: parseHotspots(fig.getAttribute('data-hotspots')),
    })))

    root.querySelectorAll('[data-media-id]').forEach(el => {
      const id = el.getAttribute('data-media-id')
      if (!id) return
      resolveMediaUrl(id)
        .then(url => { if (!cancelled) el.src = url })
        .catch(() => { if (!cancelled) el.classList.add('rte-media-broken') })
    })
    return () => { cancelled = true }
  }, [html])

  return (
    <>
      <Tag ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html || '' }} />
      {annotated.map((a, i) => createPortal(
        <AnnotatedImage mediaId={a.mediaId} alt={a.alt} hotspots={a.hotspots} />,
        a.el,
        `${i}:${a.mediaId}`,
      ))}
    </>
  )
}
