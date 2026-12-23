import { useMemo } from 'react';
import type {
  PopupAlign,
  PopupPresentation,
  PopupSide,
} from '../../../primitives/popup';
import * as PopupPrimitives from '../../../primitives/popup';
import { useSignals } from '../store';

/** What a popup's public hook (`usePopover`, `useMenu`…) returns */
export interface PopupState {
  /** Whether the popup is open */
  isOpen: boolean;
  /** Opens or closes the popup; in controlled mode it asks the parent */
  onOpenChange: (isOpen: boolean) => void;
  /** Opens the popup */
  open: () => void;
  /** Closes the popup */
  close: () => void;
  /** Opens the popup when it is closed, closes it when it is open */
  toggle: () => void;
  /** How the content is presented, from the root */
  presentation: PopupPresentation;
  /** Whether the root disables its triggers */
  isDisabled: boolean;
  /**
   * The side of the trigger the content is on, after a flip. `undefined`
   * until the content is placed, and outside the popover presentation.
   */
  side: PopupSide | undefined;
  /** The alignment of the content along the trigger, as it was asked for */
  align: PopupAlign | undefined;
}

/**
 * The state of the popup this component is in. It re-renders the caller
 * when the popup opens, closes or changes side; parts of the library do
 * not use it.
 */
export function usePopupState(): PopupState {
  const store = PopupPrimitives.usePopupStore();
  const sources = useMemo(
    () => [store.isOpen, store.config, store.position] as const,
    [store]
  );
  const values = useSignals(sources);
  const isOpen = values[0];
  const config = values[1];
  const side = values[2]?.side;
  const align = values[2]?.align;

  return useMemo(
    () => ({
      isOpen,
      onOpenChange: (next: boolean) => (next ? store.open() : store.close()),
      open: store.open,
      close: store.close,
      toggle: store.toggle,
      presentation: config.presentation,
      isDisabled: config.isDisabled,
      side,
      align,
    }),
    [store, isOpen, config, side, align]
  );
}
