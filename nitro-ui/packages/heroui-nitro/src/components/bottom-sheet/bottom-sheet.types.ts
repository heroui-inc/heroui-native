import type { ReactNode, Ref } from 'react';
import type { SheetDetent, NativeBottomSheetMethods, NativeBottomSheetProps } from 'heroui-nitro-sheet';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { CloseButtonProps } from '../close-button/close-button.types';

/** heroui-native's `BottomSheetRef`: the native sheet's methods. */
export type BottomSheetRef = NativeBottomSheetMethods;

/**
 * heroui-native's `BottomSheetProps`: every sheet prop passes through to the sheet.
 * `onPositionChange` is left out like heroui-native's; use `useBottomSheetAnimation`.
 */
export interface BottomSheetProps extends Omit<NativeBottomSheetProps, 'children' | 'onPositionChange'> {
  ref?: Ref<BottomSheetRef>;
  children?: ReactNode;
  /** @default ['auto'] */
  detents?: SheetDetent[];
  /** Defaults to the theme's `overlay` color. */
  backgroundColor?: NativeBottomSheetProps['backgroundColor'];
}

export interface BottomSheetContentProps extends ViewProps {
  children?: ReactNode;
}

export interface BottomSheetHeaderProps extends ViewProps {
  children?: ReactNode;
  /** Renders in the sheet's own header slot: it stays put while the content scrolls. */
  isSticky?: boolean;
}

export interface BottomSheetBodyProps extends ViewProps {
  children?: ReactNode;
}

export interface BottomSheetFooterProps extends ViewProps {
  children?: ReactNode;
  /** Renders in the sheet's own footer slot: it stays at the bottom while the content scrolls. */
  isSticky?: boolean;
}

export type BottomSheetCloseProps = CloseButtonProps;

export type BottomSheetTitleProps = TextProps;

export type BottomSheetDescriptionProps = TextProps;

/**
 * A live sheet value: `get()` reads it now, `addListener` runs every frame it changes and returns
 * a function that removes the listener. Stands in for heroui-native's Reanimated `SharedValue`.
 */
export interface SheetAnimatedValue {
  get(): number;
  addListener(listener: (value: number) => void): () => void;
}

/** heroui-native's `UseBottomSheetAnimationReturn`, as listenable values. */
export interface UseBottomSheetAnimationReturn {
  /** The sheet's top edge, in points from the top of the screen. */
  animatedPosition: SheetAnimatedValue;
  /** The detent index, fractional between detents; -1 when the sheet is off screen. */
  animatedIndex: SheetAnimatedValue;
  /** The sheet's visible height as a fraction of the screen. */
  animatedDetent: SheetAnimatedValue;
  /** 0 when the sheet is off screen, 1 from its first detent up. */
  progress: SheetAnimatedValue;
}

export interface BottomSheetContextValue {
  dismiss: () => void;
  animation: UseBottomSheetAnimationReturn;
  hasGrabberInset: boolean;
  hasStickyHeader: boolean;
  hasStickyFooter: boolean;
}
