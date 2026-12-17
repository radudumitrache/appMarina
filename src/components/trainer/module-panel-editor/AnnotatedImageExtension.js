import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import AnnotatedImageNodeView from './AnnotatedImageNodeView'

/**
 * Block node: a library image carrying hotspots (pins with a title, rich
 * description and attachments). Saved in the panel HTML as
 *
 *   <figure data-annotated-image data-media-ref="7" data-alt="" data-hotspots='[...]'>
 *     <img data-media-id="7" alt="">
 *   </figure>
 *
 * - x / y are percentages of the image, so pins stay put at any size.
 * - the inner <img> is a fallback for renderers that don't know the figure.
 * - RichContent.jsx upgrades the figure into <AnnotatedImage> when displayed.
 */
const AnnotatedImage = Node.create({
  name: 'annotatedImage',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      mediaId: {
        default: null,
        parseHTML: el => el.getAttribute('data-media-ref'),
        rendered: false,
      },
      alt: {
        default: '',
        parseHTML: el => el.getAttribute('data-alt') || '',
        rendered: false,
      },
      hotspots: {
        default: [],
        parseHTML: el => {
          try {
            const list = JSON.parse(el.getAttribute('data-hotspots') || '[]')
            return Array.isArray(list) ? list : []
          } catch {
            return []
          }
        },
        rendered: false,
      },
    }
  },

  parseHTML() {
    return [{ tag: 'figure[data-annotated-image]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const { mediaId, alt, hotspots } = node.attrs
    return [
      'figure',
      mergeAttributes(HTMLAttributes, {
        'data-annotated-image': '',
        'data-media-ref': mediaId ?? '',
        'data-alt': alt || '',
        'data-hotspots': JSON.stringify(hotspots ?? []),
      }),
      ['img', { 'data-media-id': mediaId ?? '', alt: alt || '' }],
    ]
  },

  addCommands() {
    return {
      setAnnotatedImage: attrs => ({ commands }) =>
        commands.insertContent({ type: this.name, attrs: { hotspots: [], alt: '', ...attrs } }),
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(AnnotatedImageNodeView)
  },
})

export default AnnotatedImage
