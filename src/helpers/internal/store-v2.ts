import type { Source } from '@heroui-native/store-core';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';

/** Keep requests separate from the accepted value published by the store. */
export function useControllableStore<
  T,
  S extends { set(value: T | undefined): void },
>(
  {
    prop,
    defaultProp,
    onChange,
  }: {
    prop?: T;
    defaultProp?: T;
    onChange?: (value: T) => void;
  },
  create: (initial: T | undefined) => S
) {
  const controlled = prop !== undefined;
  const initial = controlled ? prop : defaultProp;
  const store = useState(() => create(initial))[0];
  const latest = useRef(initial);
  const wasControlled = useRef(controlled);
  const callback = useRef(onChange);
  const settle = useReducer((n: number) => n + 1, 0)[1];

  // Reconcile even if the parent rejected a request without rendering.
  useLayoutEffect(() => {
    callback.current = onChange;
    const sync = controlled || wasControlled.current;
    wasControlled.current = controlled;
    if (sync) {
      latest.current = prop;
      store.set(prop);
    }
  });

  const setValue = useCallback(
    (next: T | ((latest: T | undefined) => T)) => {
      const value =
        typeof next === 'function'
          ? (next as (previous: T | undefined) => T)(latest.current)
          : next;
      if (Object.is(value, latest.current)) return;
      // Multiple requests before the next commit compose in order.
      latest.current = value;
      if (wasControlled.current) settle();
      else store.set(value);
      callback.current?.(value);
    },
    [store, settle]
  );

  return { store, setValue };
}

/** Adapt a core disposable to the public ref's change-only subscription. */
export function subscribeValue<T>(
  source: Source<T>,
  {
    callback,
    signal,
  }: {
    callback: (value: T, previous: T) => void;
    signal?: AbortSignal;
  }
): () => void {
  if (signal?.aborted) return () => {};
  let previous = source.peek();
  const subscription = source.subscribe((value) => {
    if (Object.is(value, previous)) return;
    const before = previous;
    previous = value;
    callback(value, before);
  });
  function unsubscribe() {
    signal?.removeEventListener('abort', unsubscribe);
    subscription.dispose();
  }
  signal?.addEventListener('abort', unsubscribe);
  return unsubscribe;
}

/** Inline callbacks see committed props without resetting the subscription. */
export function useSubscription<C extends (...args: any[]) => void>(
  subscribe: (callback: C) => (() => void) | undefined,
  callback: C,
  deps: readonly unknown[]
): void {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  useEffect(
    () => subscribe(((...args) => latest.current(...args)) as C),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller owns the subscription dependencies
    deps
  );
}
