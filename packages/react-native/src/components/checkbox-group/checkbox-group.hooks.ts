import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  useRootState as useCheckboxGroup,
  type RootRef as CheckboxGroupRootRef,
  type CheckboxGroupSubscribeOptions,
} from '../../primitives/checkbox-group';

/** Observe accepted changes without subscribing the caller to renders. */
function useCheckboxGroupSubscription(
  ref: RefObject<CheckboxGroupRootRef | null>,
  options: CheckboxGroupSubscribeOptions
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

export { useCheckboxGroup, useCheckboxGroupSubscription };
