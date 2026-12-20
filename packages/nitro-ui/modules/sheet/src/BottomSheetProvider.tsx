import type { ReactNode } from 'react'
import { NativeBottomSheet } from './NativeBottomSheet'
import type { BottomSheetStaticMethods } from './NativeBottomSheet.types'

export type { BottomSheetStaticMethods }

export interface BottomSheetProviderProps {
  children: ReactNode
}

/** The sheets' provider. The static methods need no state, so it only renders its children. */
export function BottomSheetProvider({ children }: BottomSheetProviderProps): ReactNode {
  return children
}

const staticMethods: BottomSheetStaticMethods = {
  present: (name, index, animated) => NativeBottomSheet.present(name, index, animated),
  resize: (name, index) => NativeBottomSheet.resize(name, index),
  dismiss: (name, animated) => NativeBottomSheet.dismiss(name, animated),
  dismissStack: (name, animated) => NativeBottomSheet.dismissStack(name, animated),
  dismissAll: (animated) => NativeBottomSheet.dismissAll(animated),
}

/** Controls sheets by `name`, like `NativeBottomSheet.present(name)`. */
export function useBottomSheet(): BottomSheetStaticMethods {
  return staticMethods
}
