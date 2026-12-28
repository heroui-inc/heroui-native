import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import { BottomSheetFooterView } from './BottomSheetFooterView.nitro'

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    BottomSheetFooterView: { view: BottomSheetFooterView; props: SharedViewProps }
  }
}

export const BottomSheetFooterViewHost = registerView('BottomSheetFooterView', () => new BottomSheetFooterView(), viewPropsSetters)
