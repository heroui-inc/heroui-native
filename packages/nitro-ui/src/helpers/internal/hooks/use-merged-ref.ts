import { useCallback, type Ref } from 'react';

/** Calls every ref with the same instance, so a component can keep its own ref beside the caller's. */
export function useMergedRef<T>(...refs: (Ref<T> | undefined)[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((instance: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(instance);
      else if (ref) (ref as { current: T | null }).current = instance;
    }
  }, refs);
}
