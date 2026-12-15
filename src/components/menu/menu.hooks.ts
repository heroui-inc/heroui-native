import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  useRootState as useMenuGroup,
  type GroupRef as MenuGroupRef,
  type MenuGroupSubscribeOptions,
} from '../../primitives/menu';

/** Observe accepted changes without subscribing the caller to renders. */
function useMenuGroupSubscription(
  ref: RefObject<MenuGroupRef | null>,
  options: MenuGroupSubscribeOptions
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

export { useMenuGroup, useMenuGroupSubscription };
