export { default as BottomSheet, useBottomSheetAnimation } from './bottom-sheet';
export { bottomSheetClassNames } from './bottom-sheet.styles';
// Control sheets by `name` from anywhere, and the provider for the static methods.
export { BottomSheetProvider, useBottomSheet, type SheetDetent } from 'heroui-nitro-sheet';
// Native blur, the same as the sheet's `dimBlur`: dialog backdrops and anything else above the app.
export { BlurView, type BlurViewProps } from 'heroui-nitro-sheet';
export type {
  BottomSheetBodyProps,
  BottomSheetCloseProps,
  BottomSheetContentProps,
  BottomSheetDescriptionProps,
  BottomSheetFooterProps,
  BottomSheetHeaderProps,
  BottomSheetProps,
  BottomSheetRef,
  BottomSheetTitleProps,
  SheetAnimatedValue,
  UseBottomSheetAnimationReturn,
} from './bottom-sheet.types';
