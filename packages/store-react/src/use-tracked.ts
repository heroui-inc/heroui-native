import type { EqualityFn, Source } from '@heroui-native/store-core';
import { createTracker } from '@heroui-native/store-core/tracking';
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

export interface ExternalStore<T> {
  get: () => T;
  subscribe: (listener: () => void) => () => void;
}

export function externalStore<T>(source: Source<T>): ExternalStore<T> {
  return {
    get: () => source.get(),
    subscribe(listener) {
      const handle = source.subscribe(listener);
      return () => handle.dispose();
    },
  };
}

/** Inline selectors can capture props. Only publish their reads after commit. */
export function useTracked<T>(select: () => T, equal?: EqualityFn<T>): T {
  const ref = useRef<ReturnType<typeof createTracker<T>> | null>(null);
  if (!ref.current) ref.current = createTracker(select, equal);
  const tracker = ref.current;
  const { get, commit } = tracker.prepare(select, equal);
  const value = useSyncExternalStore(tracker.subscribe, get, get);
  useLayoutEffect(commit, [commit]);
  return value;
}
