import { processColor, registerView, viewPropsSetters, type ColorValue, type SharedViewProps } from 'nitro-ui-renderer'
import type { BottomSheetView, BottomSheetContentView } from './BottomSheetView.nitro'
import type { NativeBottomSheetProps } from './NativeBottomSheet.types'

type SheetEvents = Pick<
  NativeBottomSheetProps,
  | 'onWillPresent'
  | 'onDidPresent'
  | 'onWillDismiss'
  | 'onDidDismiss'
  | 'onDismissAttempt'
  | 'onDetentChange'
  | 'onDragBegin'
  | 'onDragChange'
  | 'onDragEnd'
  | 'onPositionChange'
  | 'onBackPress'
>

interface BottomSheetViewHostProps extends SharedViewProps, SheetEvents {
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
  scrollable: boolean
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    BottomSheetView: { view: BottomSheetView; props: BottomSheetViewHostProps }
  }
}

const color = (value: ColorValue | undefined) => (value === undefined ? undefined : processColor(value))

/**
 * The sheet's props, events included: the native sheet calls its events directly, and a listener
 * is only set while the matching prop is (the per-frame ones cost nothing when unused). Events
 * carry React Native's `{ nativeEvent }` shape.
 */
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
  scrollable: (sheet, value) => { sheet.scrollable = value },
  onWillPresent: (sheet, handler) => {
    sheet.onWillPresent = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onDidPresent: (sheet, handler) => {
    sheet.onDidPresent = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onWillDismiss: (sheet, handler) => {
    sheet.onWillDismiss = handler === undefined ? undefined : () => handler({ nativeEvent: null })
  },
  onDidDismiss: (sheet, handler) => {
    sheet.onDidDismiss = handler === undefined ? undefined : () => handler({ nativeEvent: null })
  },
  onDismissAttempt: (sheet, handler) => {
    sheet.onDismissAttempt = handler === undefined ? undefined : () => handler({ nativeEvent: null })
  },
  onDetentChange: (sheet, handler) => {
    sheet.onDetentChange = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onDragBegin: (sheet, handler) => {
    sheet.onDragBegin = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onDragChange: (sheet, handler) => {
    sheet.onDragChange = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onDragEnd: (sheet, handler) => {
    sheet.onDragEnd = handler === undefined ? undefined : (info) => handler({ nativeEvent: info })
  },
  onPositionChange: (sheet, handler) => {
    sheet.onPositionChange =
      handler === undefined ? undefined : (info, realtime) => handler({ nativeEvent: { ...info, realtime } })
  },
  onBackPress: (sheet, handler) => {
    sheet.onBackPress = handler === undefined ? undefined : () => handler() === true
  },
})
