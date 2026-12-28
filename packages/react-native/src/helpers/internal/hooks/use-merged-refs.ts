import { useCallback, type Ref, type RefCallback } from 'react';

/** Assigns `value` to a callback ref or a ref object. */
function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    (ref as { current: T | null }).current = value;
  }
}

/**
 * One stable callback ref that forwards the instance to every given ref.
 * Unlike an inline `ref={(node) => …}`, React does not detach and
 * re-attach it on every render; it changes only when one of the refs does.
 */
export function useMergedRefs<T>(
  ...refs: (Ref<T> | undefined)[]
): RefCallback<T> {
  return useCallback(
    (value: T | null) => {
      for (const ref of refs) {
        assignRef(ref, value);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the refs are the deps
    refs
  );
}
