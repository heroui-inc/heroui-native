import type { BottomSheetProps } from '../../../components/bottom-sheet/bottom-sheet.types';

/**
 * Base of `bottomSheetProps`: what the content of Popover, Select and Menu takes
 * for the bottom-sheet presentation. The content renders inside a
 * `BottomSheet`, so these are the same sheet options (`detents`, `dimmed`,
 * `dimBlur`, `footer`, `scrollableRef`, …). The sheet is presented and
 * dismissed by the component's own open state.
 *
 * TrueSheet's own `presentation` (`'page' | 'form'`) is left out: on these
 * components `presentation` names how the content is shown, and it is set
 * on the root.
 */
export interface BaseBottomSheetContentProps
  extends Omit<BottomSheetProps, 'name' | 'presentation'> {
  /**
   * Additional CSS class for the sheet's content container
   */
  contentContainerClassName?: string;
}

/**
 * Props for the sheet behind `presentation="bottom-sheet"` content.
 */
export interface PopupSheetContentProps extends BottomSheetProps {
  /**
   * Additional CSS class for the sheet's content container
   */
  contentContainerClassName?: string;
  /**
   * Whether the owning popup is open. Presents the sheet when it turns
   * `true` and dismisses it when it turns `false`.
   */
  isOpen: boolean;
  /**
   * Called with `false` when the sheet is dismissed natively (drag down,
   * dimmed area tap, Android back).
   */
  onOpenChange: (open: boolean) => void;
}
