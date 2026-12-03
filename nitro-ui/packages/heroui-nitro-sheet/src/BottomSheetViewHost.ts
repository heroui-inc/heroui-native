import { processColor, registerView, viewPropsSetters, type ColorValue, type SharedViewProps } from 'nitro-ui-renderer'
import type { BottomSheetView, BottomSheetContentView } from './BottomSheetView.nitro'

interface BottomSheetViewHostProps extends SharedViewProps {
  sheet: BottomSheetView
  content: BottomSheetContentView
  detents: number[]
  maxContentHeight: number | undefined
  grabber: boolean
  cornerRadius: number | undefined
  backgroundColor: ColorValue | undefined
  dismissible: boolean
  draggable: boolean
  dimmed: boolean
  dimmedDetentIndex: number
  dimColor: ColorValue | undefined
  dimOpacity: number | undefined
  dimBlur: string | undefined
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    BottomSheetView: { view: BottomSheetView; props: BottomSheetViewHostProps }
  }
}

const color = (value: ColorValue | undefined) => (value === undefined ? undefined : processColor(value))

export const BottomSheetViewHost = registerView('BottomSheetView', (props) => props.sheet, {
  ...viewPropsSetters,
  content: (sheet, content) => { sheet.content = content },
  detents: (sheet, value) => { sheet.detents = value },
  maxContentHeight: (sheet, value) => { sheet.maxContentHeight = value },
  grabber: (sheet, value) => { sheet.grabber = value },
  cornerRadius: (sheet, value) => { sheet.sheetCornerRadius = value },
  backgroundColor: (sheet, value) => { sheet.sheetBackgroundColor = color(value) },
  dismissible: (sheet, value) => { sheet.dismissible = value },
  draggable: (sheet, value) => { sheet.draggable = value },
  dimmed: (sheet, value) => { sheet.dimmed = value },
  dimmedDetentIndex: (sheet, value) => { sheet.dimmedDetentIndex = value },
  dimColor: (sheet, value) => { sheet.dimColor = color(value) },
  dimOpacity: (sheet, value) => { sheet.dimOpacity = value },
  dimBlur: (sheet, value) => { sheet.dimBlur = value },
})
