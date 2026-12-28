import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import { usePopupState } from '../../helpers/internal/popup/use-popup-state';
import {
  useRootState,
  useItemContext as useSelectItem,
  type RootRef as SelectRef,
  type SelectSubscribeOptions,
} from '../../primitives/select';
import type { UseSelectReturn } from './select.types';

/**
 * The state of the select this component is in: its value
 * (`value`, `onValueChange`, `selectionMode`) and its popup (`isOpen`,
 * `open()`, `close()`, `toggle()`).
 */
function useSelect(): UseSelectReturn {
  const popup = usePopupState();
  const selection = useRootState();
  return useMemo(() => ({ ...popup, ...selection }), [popup, selection]);
}

/** Observe accepted changes without subscribing the caller to renders. */
function useSelectSubscription(
  ref: RefObject<SelectRef | null>,
  options: SelectSubscribeOptions
): void {
  const { callback, signal } = options;
  const latest = useRef(callback);

  useLayoutEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(
    () =>
      ref.current?.subscribe({
        signal,
        callback: (next, previous) => latest.current(next, previous),
      }),
    [ref, signal]
  );
}

export { useSelect, useSelectItem, useSelectSubscription };
