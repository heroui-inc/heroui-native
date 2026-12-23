import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  useRootState as useRadioGroup,
  type RootRef as RadioGroupRootRef,
  type RadioGroupSubscribeOptions,
} from '../../primitives/radio-group';

/** Observe accepted changes without subscribing the caller to renders. */
function useRadioGroupSubscription(
  ref: RefObject<RadioGroupRootRef | null>,
  options: RadioGroupSubscribeOptions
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

export { useRadioGroup, useRadioGroupSubscription };
