import type { EqualityFn } from '@heroui-native/store-core';
import { useLayoutEffect, useRef } from 'react';

export type PropEquality<P> = { [K in keyof P]?: EqualityFn<P[K]> };
type Writable<T> = {
  peek(): T;
  set(value: T | ((prev: T) => T)): void;
};
type Cells<P> = { [K in keyof P]-?: Writable<P[K]> };

function asValue<T>(value: T) {
  return () => value;
}

// Fixed-shape internal props. Cache both the keys and the batch callback:
// no Object.keys or per-prop closures on subsequent commits.
function bind<P extends object, S>(
  initial: P,
  create: (initial: P, keys: (keyof P)[]) => { props: Cells<P>; store: S },
  batch: (publish: () => void) => void,
  equal?: PropEquality<P>
) {
  const keys = Object.keys(initial) as (keyof P)[];
  const { props, store } = create(initial, keys);
  let pending: P | undefined;
  function publish() {
    const next = pending;
    if (next === undefined) return;
    pending = undefined;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (key === undefined) continue;
      const prop = props[key];
      const prev = prop.peek();
      const value = next[key];
      if (Object.is(prev, value) || equal?.[key]?.(prev, value)) continue;
      prop.set(typeof value === 'function' ? asValue(value) : value);
    }
  }
  function sync(next: P) {
    pending = next;
    batch(publish);
  }
  return { store, sync };
}

export function usePropStore<P extends object, S>(
  inputs: P,
  create: (initial: P, keys: (keyof P)[]) => { props: Cells<P>; store: S },
  batch: (publish: () => void) => void,
  equal?: PropEquality<P>
): S {
  const ref = useRef<ReturnType<typeof bind<P, S>> | null>(null);
  if (!ref.current) ref.current = bind(inputs, create, batch, equal);
  const binding = ref.current;
  useLayoutEffect(() => binding.sync(inputs));
  return binding.store;
}
