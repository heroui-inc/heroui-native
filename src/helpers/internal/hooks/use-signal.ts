import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  boundSource,
  createSelectionGetter,
  is,
  linkSubscriber,
  shallowEqual,
  signal,
  subscribeSelection,
  unlinkSubscriber,
  type EqualityFn,
  type KeyedComputed,
  type KeyedSelector,
  type KeyedSignal,
  type ReadonlySignal,
  type Signal,
  type SignalValues,
  type StoreListener,
  type Subscriber,
} from '../utils/signal';

const identity = <T>(value: T) => value;

/**
 * A stable function that always calls the latest `callback` (latest-ref):
 * listeners and effects can take inline callbacks without resubscribing.
 */
function useCallbackRef<T extends (...args: any[]) => any>(
  callback: T | undefined
): T {
  const callbackRef = useRef(callback);

  // Layout effect: the ref is current before paint and before other effects run.
  useLayoutEffect(() => {
    callbackRef.current = callback;
  });

  // https://github.com/facebook/react/issues/19240
  return useMemo(() => ((...args) => callbackRef.current?.(...args)) as T, []);
}

/**
 * Subscribes a component to a store. With a `selector`, the component
 * re-renders only when the selected slice changes by `isEqual`
 * (`Object.is` by default), not on every store write.
 *
 * Select the smallest value that controls the output, e.g. a row reads
 * `(state) => state.selectedIndex === index` instead of the whole state.
 * Inline selectors are fine: an equal result keeps the previous reference.
 */
export function useSignal<T>(store: ReadonlySignal<T>): T;
export function useSignal<T, S>(
  store: ReadonlySignal<T>,
  selector: (state: T) => S,
  isEqual?: EqualityFn<S>
): S;
export function useSignal<T, S>(
  store: ReadonlySignal<T>,
  selector: (state: T) => S = identity as (state: T) => S,
  isEqual: EqualityFn<S> = is
): S {
  // The selection of the last render, for a getter rebuilt with a new
  // (e.g. inline) selector. Updated during render rather than in an effect:
  // a passive effect per subscribed component is the largest part of
  // mounting many rows, and this is a pure cache (a value from a discarded
  // render is only ever reused when equal to the new one).
  const previousRef = useRef<{ value: S } | null>(null);

  const getSelection = useMemo(
    () =>
      createSelectionGetter(
        store.get,
        selector,
        isEqual,
        () => previousRef.current
      ),
    [store, selector, isEqual]
  );

  const selection = useSyncExternalStore(
    store.subscribe,
    getSelection,
    getSelection
  );

  if (previousRef.current === null) {
    previousRef.current = { value: selection };
  } else {
    previousRef.current.value = selection;
  }

  return selection;
}

/**
 * Runs `listener` when the selected slice of a store changes, without
 * re-rendering the component. Use it for commands caused by state
 * changes, such as scrolling a native list to a new value.
 *
 * The listener always sees the latest props (latest-ref); pass a stable
 * `selector` (module-level or `useCallback`), since changing it
 * re-subscribes and resets the previous value.
 */
export function useSignalEffect<T, S>(
  store: ReadonlySignal<T>,
  selector: (state: T) => S,
  listener: (next: S, previous: S) => void,
  isEqual: EqualityFn<S> = is
): void {
  const handleChange = useCallbackRef(listener);

  useEffect(
    () => subscribeSelection(store, selector, handleChange, isEqual),
    [store, selector, isEqual, handleChange]
  );
}

/**
 * The hook form of a component's ref `subscribe`: subscribes in an effect
 * and unsubscribes on unmount, so callers cannot leak a subscription.
 * `callback` always sees the latest props (latest-ref): an inline callback
 * does not resubscribe. Resubscribes when `subscribe` or `deps` change.
 *
 * Built on the same plain function the ref method uses, e.g.
 *
 *     export const useSelectSubscription = (ref, options) =>
 *       useSubscription(
 *         (callback) => ref.current?.subscribe({ ...options, callback }),
 *         options.callback,
 *         [ref, options.name]
 *       );
 */
export function useSubscription<C extends (...args: any[]) => void>(
  subscribe: (callback: C) => (() => void) | undefined,
  callback: C,
  deps: readonly unknown[]
): void {
  const handleChange = useCallbackRef(callback) as unknown as C;
  // `subscribe` is usually inline: `deps` decides when to resubscribe.
  const subscribeRef = useRef(subscribe);
  subscribeRef.current = subscribe;
  useEffect(
    () => subscribeRef.current(handleChange),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `deps` is the caller's
    [handleChange, ...deps]
  );
}

/**
 * Subscribes a component to "is `key` selected" on a keyed selector. The
 * component re-renders only when its own key becomes selected or stops
 * being selected; other keys' changes do not wake it.
 */
export function useKeyedSelection<K>(
  selector: KeyedSelector<K>,
  key: K
): boolean {
  // The per-key handle is cached by the store: no hook state, no closures
  // per render, and every row reading the same key shares it.
  const handle = boundSource(selector.at(key));
  return useSyncExternalStore(handle.subscribe, handle.get, handle.get);
}

/**
 * Subscribes a component to the value of `key` on a keyed value selector
 * (see `keyedComputed`). The component re-renders only when its
 * own key's value changes; changes of other keys do not wake it, and do not
 * run its selector.
 */
export function useKeyedComputed<K, V>(
  selector: KeyedComputed<K, V>,
  key: K
): V {
  // The per-key handle is cached by the store: no hook state, no closures
  // per render, and every row reading the same key shares it.
  const handle = boundSource(selector.at(key));
  return useSyncExternalStore(handle.subscribe, handle.get, handle.get);
}

/**
 * Subscribes a component to one key of a cell store (see
 * `keyedSignal`). The component re-renders only when that key's value
 * changes; writes to other keys never call its listener.
 */
export function useKeyedSignal<K, V>(store: KeyedSignal<K, V>, key: K): V {
  // The per-key handle is cached by the store: no hook state, no closures
  // per render, and every row reading the same key shares it.
  const handle = boundSource(store.at(key));
  return useSyncExternalStore(handle.subscribe, handle.get, handle.get);
}

// --------------------------------------------------
// Several sources, one subscription
// --------------------------------------------------

type AnySources = readonly ReadonlySignal<any>[];

/**
 * Per-component record of `useSignals`, and the component's node in the
 * store graph (a `Subscriber`: its links to the sources sit in the
 * sources' subscriber lists and in its own dep list). Created at one object
 * literal with every field initialized, so every record shares one hidden
 * class on Hermes; fields are updated in place, never added.
 */
type SignalsRecord = Subscriber & {
  sources: AnySources;
  /** Last value read from each source (owned; copied before exposing). */
  values: unknown[];

  select: ((...values: any[]) => unknown) | undefined;
  result: unknown;
  /** The snapshot React compares: bumped only when `result` changes. */
  version: number;
  subscribe: (listener: StoreListener) => () => void;
  unsubscribe: () => void;
  getSnapshot: () => number;
};

const NO_SOURCES: AnySources = [];
/** Never equal to a store value: forces a first read. */
const UNSET = {};
const subscribeNothing = () => noop;
const noop = () => {};
const zero = () => 0;

const unsetValues = (length: number): unknown[] => {
  const values = new Array<unknown>(length);
  for (let i = 0; i < length; i++) {
    values[i] = UNSET;
  }
  return values;
};

/**
 * Reads every source; returns whether the exposed result changed. No
 * allocation when no source changed.
 */
function refreshStores(record: SignalsRecord): boolean {
  const sources = record.sources;
  const length = sources.length;
  const values = record.values;
  // Fast path (every notify and React re-check): compare until the first
  // difference, with no state shuffled between iterations.
  let i = 0;
  while (i < length && is(sources[i]!.get(), values[i])) {
    i += 1;
  }
  if (i === length) {
    return false;
  }
  // Slow path: something changed. Without `select` the values array is the
  // exposed tuple, so copy it before writing.
  const next = record.select === undefined ? values.slice() : values;
  for (; i < length; i++) {
    next[i] = sources[i]!.get();
  }
  record.values = next;
  if (record.select === undefined) {
    record.result = next;
    return true;
  }
  // `apply` with the owned array: positional arguments without spread
  // (spread and destructuring run the iterator protocol on Hermes).
  const result = record.select.apply(undefined, next);
  if (shallowEqual(record.result, result)) {
    return false;
  }
  record.result = result;
  return true;
}

function createSignalsRecord(): SignalsRecord {
  const record: SignalsRecord = {
    deps: null,
    depsTail: null,
    flags: 0,
    nextQueued: null,
    fn: null,
    sources: NO_SOURCES,
    values: [],
    select: undefined,
    result: undefined,
    version: 0,
    subscribe: subscribeNothing,
    unsubscribe: noop,
    getSnapshot: zero,
  };
  record.unsubscribe = () => unlinkSubscriber(record);
  record.getSnapshot = () => {
    if (refreshStores(record)) {
      record.version += 1;
    }
    return record.version;
  };
  return record;
}

/**
 * The `subscribe` React gets for one list of sources: links the record to
 * every source (one link per source, no handles array, no closure per
 * source). A new function per list of sources, so React resubscribes when
 * they change; the unsubscribe function is the record's, created once.
 */
function createSubscribe(record: SignalsRecord, sources: AnySources) {
  return (listener: StoreListener) => {
    linkSubscriber(record, sources, listener);
    return record.unsubscribe;
  };
}

function sameSources(a: AnySources, b: AnySources): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Reads several stores with ONE `useSyncExternalStore`: one hook slot pair
 * and one subscribe effect per component however many sources it reads,
 * instead of one per value. A write to a source wakes only the components
 * subscribed to that source (keep sources O(1): `cells.at(key)`,
 * `selector.at(key)`).
 *
 * - Without `select`, returns the values as a tuple (a new tuple only when
 *   a value changed).
 * - With `select`, returns `select(...values)`, re-rendering only when its
 *   result changes by `shallowEqual`.
 *
 * `getSnapshot` returns a version number bumped only when the result
 * changes, so React's comparison is one `Object.is` and nothing allocates
 * while nothing changed. Pass handles with stable identity (the `at(key)`
 * views are cached); the array itself may be inline.
 */
export function useSignals<const S extends AnySources>(
  sources: S
): SignalValues<S>;
export function useSignals<const S extends AnySources, R>(
  sources: S,
  select: (...values: SignalValues<S>) => R
): R;
export function useSignals(
  sources: AnySources,

  select?: (...values: any[]) => unknown
): unknown {
  // Index access, not `const [record] = …`: array destructuring runs the
  // iterator protocol on Hermes.
  // `useRef` + lazy init instead of `useState(init)`: React's useState
  // mount allocates an update queue and a bound dispatch per component;
  // useRef allocates one `{ current }`.
  const ref = useRef<SignalsRecord | null>(null);
  let record = ref.current;
  if (record === null) {
    record = createSignalsRecord();
    ref.current = record;
  }
  if (!sameSources(record.sources, sources)) {
    record.sources = sources;
    record.values = unsetValues(sources.length);
    record.subscribe = createSubscribe(record, sources);
  }
  if (select !== record.select) {
    record.select = select;
    // Re-derive with the new selector on the next read; an equal result
    // keeps the version (no extra render).
    record.values = unsetValues(sources.length);
  }
  useSyncExternalStore(
    record.subscribe,
    record.getSnapshot,
    record.getSnapshot
  );
  return record.result;
}

type UseControllableStoreParams<T> = {
  /** Controlled value. When defined, the caller owns the value. */
  prop?: T | undefined;
  /** Initial value in uncontrolled mode. */
  defaultProp?: T | undefined;
  /** Called with every requested change, controlled or not. */
  onChange?: (value: T) => void;
  /**
   * Controlled mode only: write a requested value into the store right
   * away, in the commit of the event that requested it, and reconcile it
   * with the accepted prop after that commit (reverting it when the parent
   * rejects the request).
   *
   * Use it for values a native view already shows before JS accepts them,
   * such as the text of a `TextInput`. Without it, the accepted prop reaches
   * the store one commit late, so the input briefly gets its previous
   * `value` back, which resets IME composition (Korean, Japanese, Chinese).
   */
  optimistic?: boolean;
};

/**
 * Controlled / uncontrolled state backed by a store.
 *
 * - Uncontrolled: the store owns the value; `setValue` writes it.
 * - Controlled: the caller owns the value (React state, or any state
 *   manager that hands it back as a prop). The prop is written into the
 *   store before paint, which is the single bridge between the two; the
 *   store never diverges from an accepted prop.
 *
 * `setValue` accepts an updater that receives the latest requested value,
 * even before a controlled prop round-trips. Several writes in one tick
 * (e.g. two wheels committing together) therefore compose instead of
 * overwriting each other.
 */
export function useControllableSignal<T>({
  prop,
  defaultProp,
  onChange,
  optimistic = false,
}: UseControllableStoreParams<T>): {
  store: ReadonlySignal<T | undefined>;
  setValue: (next: T | ((latest: T | undefined) => T)) => void;
  getLatest: () => T | undefined;
  isControlled: boolean;
} {
  const isControlled = prop !== undefined;
  // Index access, not destructuring: on Hermes `const [a] = …` runs the
  // iterator protocol on every render.
  const store = useState<Signal<T | undefined>>(() =>
    signal<T | undefined>(isControlled ? prop : defaultProp)
  )[0];

  const latestRef = useRef<T | undefined>(store.get());
  const isControlledRef = useRef(isControlled);
  isControlledRef.current = isControlled;
  const propRef = useRef(prop);
  propRef.current = prop;
  const optimisticRef = useRef(optimistic);
  optimisticRef.current = optimistic;
  const handleChange = useCallbackRef(onChange);

  // Bridge: an accepted controlled value (or the switch back to
  // uncontrolled) lands in the store before paint.
  const wasControlledRef = useRef(isControlled);
  useLayoutEffect(() => {
    if (isControlled) {
      latestRef.current = prop;
      store.set(prop);
    } else if (wasControlledRef.current) {
      latestRef.current = undefined;
      store.set(undefined);
    }
    wasControlledRef.current = isControlled;
  }, [isControlled, prop, store]);

  // A controlled request the parent rejected (never passed back) must not
  // linger as the base for the next updater: after each commit, the latest
  // value is the accepted one again. `setValue` schedules a render of its
  // own for every controlled request, so this runs even when the parent
  // rejects by not rendering. React batches that render with the parent's
  // update, and writes in the same tick still compose before it commits.
  // An optimistic request is reconciled here too: the store goes back to
  // the accepted prop (a no-op when the parent passed the request back).
  const scheduleSettle = useReducer((count: number) => count + 1, 0)[1];
  useLayoutEffect(() => {
    if (isControlledRef.current) {
      if (optimisticRef.current) {
        store.set(propRef.current);
      }
      latestRef.current = store.get();
    }
  });

  const setValue = useCallback(
    (next: T | ((latest: T | undefined) => T)) => {
      const value =
        typeof next === 'function'
          ? (next as (latest: T | undefined) => T)(latestRef.current)
          : next;
      if (is(value, latestRef.current)) {
        return;
      }
      latestRef.current = value;
      if (isControlledRef.current) {
        scheduleSettle();
        if (optimisticRef.current) {
          store.set(value);
        }
      } else {
        store.set(value);
      }
      handleChange(value);
    },
    [store, handleChange, scheduleSettle]
  );

  const getLatest = useCallback(() => latestRef.current, []);

  return { store, setValue, getLatest, isControlled };
}
