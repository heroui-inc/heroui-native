import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import type { ToastStackView } from './ToastStackView.nitro'

interface ToastStackViewHostProps extends SharedViewProps {
  stack: ToastStackView
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    ToastStackView: { view: ToastStackView; props: ToastStackViewHostProps }
  }
}

/** Places the stack's empty placeholder in the page, which gives it the window to show in. */
export const ToastStackViewHost = registerView('ToastStackView', (props) => props.stack, viewPropsSetters)
