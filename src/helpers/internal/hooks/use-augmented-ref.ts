import * as React from 'react';
import { useImperativeHandle, useRef } from 'react';

interface AugmentRefProps<T> {
  ref: React.Ref<T>;
  methods?: Record<string, (...args: any[]) => any>;
  deps?: any[];
}

export function useAugmentedRef<T>({
  ref,
  methods,
  deps = [],
}: AugmentRefProps<T>) {
  const augmentedRef = useRef<T>(null);

  useImperativeHandle(
    ref,
    () => {
      if (typeof augmentedRef === 'function' || !augmentedRef?.current) {
        return {} as T;
      }
      // Host instances define `measure`, `focus`, etc. on their prototype, so
      // spreading the instance into a new object would drop them.
      return Object.assign(augmentedRef.current, methods);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );
  return augmentedRef;
}
