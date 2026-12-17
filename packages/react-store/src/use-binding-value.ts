import { useMemo, useSyncExternalStore } from 'react';

interface BindingValue<T> {
  peek(): T;
  subscribe(listener: () => void): { dispose(): void };
}

const empty = {
  get: () => undefined,
  subscribe: () => () => {},
};

/** Read a single optional binding without making the containing component observe text. */
export function useBindingValue<T>(source: BindingValue<T> | undefined) {
  const store = useMemo(
    () =>
      source
        ? {
            get: () => source.peek(),
            subscribe(notify: () => void) {
              const link = source.subscribe(notify);
              return () => link.dispose();
            },
          }
        : empty,
    [source]
  );
  return useSyncExternalStore<T | undefined>(
    store.subscribe,
    store.get,
    store.get
  );
}
