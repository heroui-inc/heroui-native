import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import type { OverlayContentView, OverlayView } from './OverlayView.nitro'

interface OverlayViewHostProps extends SharedViewProps {
  overlay: OverlayView
  content: OverlayContentView
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    OverlayView: { view: OverlayView; props: OverlayViewHostProps }
  }
}

export const OverlayViewHost = registerView('OverlayView', (props) => props.overlay, {
  ...viewPropsSetters,
  content: (overlay, content) => { overlay.content = content },
})
