import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  useRootState as useSelect,
  useItemContext as useSelectItem,
  type RootRef as SelectRef,
  type SelectSubscribeOptions,
} from '../../primitives/select';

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
