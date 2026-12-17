import '../css/crew/module-reader/VRPanel.css'
import RichContent from './RichContent'
import HotspotDialog from './HotspotDialog'

/** Centered window showing a hotspot: title, rich description and attachments. Shared by VR and image hotspots. */
export default function AnchorPopup({ anchor, onClose }) {
  if (!anchor) return null
  const body = anchor.description ?? anchor.content ?? ''
  const docs = anchor.documents ?? []
  return (
    <HotspotDialog label={anchor.title} onClose={onClose}>
      <article className="lr-anchor-popup">
        <div className="lr-anchor-header">
          <h3 className="lr-anchor-title">{anchor.title}</h3>
          <button className="lr-anchor-close" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="lr-anchor-divider" />
        <div className="lr-anchor-scroll">
          <RichContent className="lr-anchor-body lr-prose" html={body} />
          {docs.length > 0 && (
            <div className="lr-anchor-docs">
              <div className="lr-anchor-docs-label">Attachments</div>
              <ul className="lr-anchor-docs-list">
                {docs.map(doc => (
                  <li key={doc.id} className="lr-anchor-doc-item">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="lr-anchor-doc-icon">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <span className="lr-anchor-doc-name" title={doc.name}>{doc.name}</span>
                    <div className="lr-anchor-doc-actions">
                      {doc.mime_type === 'application/pdf' ? (
                        <a href={doc.download_url} target="_blank" rel="noreferrer" className="lr-anchor-doc-btn" title="Open in new tab">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                            <polyline points="15 3 21 3 21 9"/>
                            <line x1="10" y1="14" x2="21" y2="3"/>
                          </svg>
                        </a>
                      ) : (
                        <a href={doc.download_url} download={doc.name} className="lr-anchor-doc-btn" title="Download">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                          </svg>
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </article>
    </HotspotDialog>
  )
}
