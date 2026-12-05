/* eslint-disable no-bitwise -- node flags are one bit field, as in
   alien-signals: one integer per node instead of several booleans. */
/**
 * Minimal external store used for component state that many narrow
 * consumers read (selection, group values, drafts).
 *
 * Principles:
 * - One canonical owner. State lives here, not in React state plus a copy.
 * - Reads without subscribing (`get`) for event handlers and native
 *   commands; rendering subscribes through `useSignal` with a selector,
 *   so a component re-renders only when the slice it reads changes.
 * - No-op writes (`Object.is`) notify nobody.
 * - `batch` coalesces writes into one notification per store.
 *
 * Share a store through React context by its reference (which never
 * changes), never by its value; context re-renders every consumer on each
 * value change, a store subscription re-renders only the affected ones.
 */

export type StoreListener = () => void;

/**
 * `Object.is`, read once. On Hermes, each `Object.is(…)` in a hot path is a
 * global-object lookup of `Object` plus a property read before the call; a
 * module binding is one environment load.
 */
export const is: (a: unknown, b: unknown) => boolean = Object.is;

/**
 * Read side of a signal (a `signal`, a `computed`, a keyed entry): what
 * `useSignal` / `useSignalEffect` need.
 */
export interface ReadonlySignal<T> {
  /** Current value. Never subscribes; safe in handlers and worklet bridges. */
  get: () => T;
  /** Registers a listener for value changes. Returns the unsubscribe function. */
  subscribe: (listener: StoreListener) => () => void;
}

export interface Signal<T> extends ReadonlySignal<T> {
  /**
   * Replaces the value, or derives it from the current one. Notifies
   * subscribers unless the next value is `Object.is`-equal to the current.
   */
  set: (next: T | ((prev: T) => T)) => void;
}

/** The value types of a tuple of signals: `[Signal<A>, Signal<B>]` -> `[A, B]`. */
export type SignalValues<S extends readonly ReadonlySignal<any>[]> = {
  readonly [I in keyof S]: S[I] extends ReadonlySignal<infer V> ? V : never;
};

// --------------------------------------------------
// Reactive graph
// --------------------------------------------------

/*
 * A push-pull graph in the style of alien-signals (Vue 3.6), Preact signals
 * and Reactively, sized for explicit subscriptions on Hermes:
 *
 * - Nodes: a `Dep` is something others depend on (a store, a cell, a keyed
 *   entry, a computed); a `Subscriber` depends on several deps (a
 *   `useSignals` row, a computed). A computed is both.
 * - Edges: one `Link` object per dependency, in TWO lists at once: the
 *   dep's subscribers (doubly linked: O(1) unsubscribe in any order) and the
 *   subscriber's deps. A single-listener subscription keeps its listener on
 *   the link itself: `subscribe` allocates the link and its closure only.
 * - Push: a write walks its own subscriber list once. Plain listeners run
 *   right there (no queue); a computed is only marked DIRTY and queued as
 *   ONE node, however many subscribers it has; multi-source subscribers
 *   are queued once per round.
 * - Pull: a queued computed recomputes when its turn comes (or earlier, if
 *   something reads it), only if an input value changed, and announces
 *   itself to its subscribers only if its value changed (equality cut-off:
 *   an unchanged computed costs O(1), not O(subscribers)). Queued deps run
 *   before queued subscribers, and a computed reads its inputs (refreshing
 *   them first), so dependencies settle before dependents: no topological
 *   sort, no double computation, no glitches.
 * - No recursion while walking, no Array/Set/Map in the core: queues and
 *   lists are intrusive; node state is one integer of bit flags.
 */

const DIRTY = 1;
const QUEUED = 2;
const ACTIVE = 4;
const COMPUTED = 8;
const SELECTION = 16;
const KEYED_VALUE = 32;
const BRIDGE = 64;
/** Deps that react to gaining their first / losing their last subscriber. */
const HOOKED = COMPUTED | SELECTION | KEYED_VALUE | BRIDGE;

/** A node others depend on. */
interface Dep {
  subs: Link | null;
  subsTail: Link | null;
  flags: number;
  /** Next dep in the queue of deps to announce (intrusive). */
  nextQueued: Dep | null;
}

/** A node that depends on several deps: a `useSignals` row. */
export interface Subscriber {
  deps: Link | null;
  depsTail: Link | null;
  flags: number;
  /** Next subscriber in the run queue (intrusive). */
  nextQueued: Subscriber | null;
  fn: StoreListener | null;
}

/** One dependency edge, in `dep`'s subscriber list and `sub`'s dep list. */
interface Link {
  dep: Dep;
  /** `null` for a single-listener subscription: the link carries `fn`. */
  sub: Subscriber | null;
  prevSub: Link | null;
  nextSub: Link | null;
  nextDep: Link | null;
  /** Walk round it was created in: links added during a walk wait. */
  epoch: number;
  /**
   * The listener of a single-listener subscription. A link is alive while
   * `fn` or `sub` is set; `detach` clears both.
   */
  fn: StoreListener | null;
}

/** `computed`: a lazy value over an explicit list of sources. */
type Computed = Dep &
  ReadonlySignal<unknown> & {
    deps: Link | null;
    depsTail: Link | null;
    /** Bumped when the value changes. */
    version: number;
    /** The version its subscribers were last told about. */
    announced: number;
    sources: readonly ReadonlySignal<unknown>[];
    /** Source values the cached value was computed from (owned). */
    inputs: unknown[];
    hasValue: boolean;
    value: unknown;
    compute: (...values: unknown[]) => unknown;
  };

/** A dep standing in for a store this module did not create. */
type Bridge = Dep & {
  source: ReadonlySignal<unknown>;
  release: (() => void) | null;
};

/** Increments per walk; a link records the round it was created in. */
let epoch = 0;

/** Links `sub` to `dep` (a multi-source subscriber or a computed). */
function attach(dep: Dep, sub: Subscriber): void {
  if ((dep.flags & HOOKED) !== 0 && dep.subs === null) {
    watch(dep, dep.flags);
  }
  const tail = dep.subsTail;
  // Same key order as in `subscribeDep`: one hidden class for every link.
  const link: Link = {
    dep,
    sub,
    prevSub: tail,
    nextSub: null,
    nextDep: null,
    epoch,
    fn: null,
  };
  if (tail === null) {
    dep.subs = link;
  } else {
    tail.nextSub = link;
  }
  dep.subsTail = link;
  const depsTail = sub.depsTail;
  if (depsTail === null) {
    sub.deps = link;
  } else {
    depsTail.nextDep = link;
  }
  sub.depsTail = link;
}

/**
 * Removes `link` from its dep's list. Its own `nextSub` stays, so a walk
 * paused on it continues; `fn` and `sub` are cleared, so a walk skips it.
 */
function detach(link: Link): void {
  link.fn = null;
  link.sub = null;
  const dep = link.dep;
  const prev = link.prevSub;
  const next = link.nextSub;
  if (prev === null) {
    dep.subs = next;
  } else {
    prev.nextSub = next;
  }
  if (next === null) {
    dep.subsTail = prev;
  } else {
    next.prevSub = prev;
  }
  if (dep.subs === null && (dep.flags & HOOKED) !== 0) {
    unwatch(dep, dep.flags);
  }
}

/** Unsubscribes `sub` from all its deps (it stays reusable). */
function releaseSubscriber(sub: Subscriber): void {
  sub.flags &= ~ACTIVE;
  let link = sub.deps;
  sub.deps = null;
  sub.depsTail = null;
  while (link !== null) {
    const next = link.nextDep;
    detach(link);
    link = next;
  }
}

/** `source` as a graph node: itself, or a bridge for a foreign store. */
function depOf(source: ReadonlySignal<unknown>): Dep {
  if ((source as Partial<Dep>).subsTail !== undefined) {
    return source as unknown as Dep;
  }
  const bridge: Bridge = {
    subs: null,
    subsTail: null,
    flags: BRIDGE,
    nextQueued: null,
    source,
    release: null,
  };
  return bridge;
}

function watch(dep: Dep, flags: number): void {
  if ((flags & COMPUTED) !== 0) {
    const node = dep as Computed;
    const sub = node as unknown as Subscriber;
    const sources = node.sources;
    for (let i = 0; i < sources.length; i++) {
      attach(depOf(sources[i]!), sub);
    }
    refreshComputed(node);
    node.announced = node.version;
  } else if ((flags & SELECTION) !== 0) {
    const owner = (dep as SelectionEntry<unknown>).owner;
    if (owner.count++ === 0) {
      owner.activate();
    }
  } else if ((flags & KEYED_VALUE) !== 0) {
    const entry = dep as ValueEntry<unknown, unknown>;
    entry.owner.watch(entry);
  } else {
    const bridge = dep as Bridge;
    bridge.release = bridge.source.subscribe(() => notify(bridge));
  }
}

function unwatch(dep: Dep, flags: number): void {
  if ((flags & COMPUTED) !== 0) {
    releaseSubscriber(dep as unknown as Subscriber);
    dep.flags &= ~DIRTY;
  } else if ((flags & SELECTION) !== 0) {
    const owner = (dep as SelectionEntry<unknown>).owner;
    if (--owner.count === 0) {
      owner.deactivate();
    }
  } else if ((flags & KEYED_VALUE) !== 0) {
    const entry = dep as ValueEntry<unknown, unknown>;
    entry.owner.unwatch(entry);
  } else {
    const bridge = dep as Bridge;
    const release = bridge.release;
    bridge.release = null;
    release?.();
  }
}

// --------------------------------------------------
// Push: walking, queues, flushing
// --------------------------------------------------

let batchDepth = 0;
/** A walk or a drain is running: writes are queued, not walked nested. */
let isFlushing = false;
/** Deps to announce: batched or nested writes, computeds to settle. */
let depHead: Dep | null = null;
let depTail: Dep | null = null;
/** Multi-source subscribers to run, once per round. */
let subHead: Subscriber | null = null;
let subTail: Subscriber | null = null;
/**
 * First error thrown by a listener, subscriber or computed during the
 * current round. The round still reaches every subscriber and empties the
 * queues; the error is rethrown once it ends (see `rethrowRoundError`).
 */
let hasRoundError = false;
let roundError: unknown;

function recordRoundError(error: unknown): void {
  if (!hasRoundError) {
    hasRoundError = true;
    roundError = error;
  }
}

/** Rethrows the round's first error, if any, and clears it. */
function rethrowRoundError(): void {
  if (hasRoundError) {
    const error = roundError;
    hasRoundError = false;
    roundError = undefined;
    throw error;
  }
}

function enqueueDep(dep: Dep): void {
  if (depTail === null) {
    depHead = dep;
  } else {
    depTail.nextQueued = dep;
  }
  depTail = dep;
}

/**
 * Announces a change of `dep` to its subscriber list: plain listeners run
 * now, a computed is marked and queued once, a multi-source subscriber is
 * queued once. Links created during this walk are skipped (they start with
 * the next change); links removed before their turn are skipped.
 */
function walk(dep: Dep): void {
  const round = ++epoch;
  let link = dep.subs;
  // One `try` around the loop (no cost on the common path): a throwing
  // listener is recorded and the walk resumes at the next link, so one
  // failing subscriber cannot starve the ones after it.
  for (;;) {
    try {
      while (link !== null) {
        // Plain listeners first: `fn`, `epoch` and `nextSub` are the only
        // loads on the common path.
        const fn = link.fn;
        if (fn !== null) {
          if (link.epoch !== round) {
            fn();
          }
        } else {
          const sub = link.sub;
          if (sub !== null && link.epoch !== round) {
            const flags = sub.flags;
            if ((flags & COMPUTED) !== 0) {
              sub.flags = flags | DIRTY | QUEUED;
              if ((flags & QUEUED) === 0) {
                enqueueDep(sub as unknown as Dep);
              }
            } else if ((flags & (ACTIVE | QUEUED)) === ACTIVE) {
              sub.flags = flags | QUEUED;
              if (subTail === null) {
                subHead = sub;
              } else {
                subTail.nextQueued = sub;
              }
              subTail = sub;
            }
          }
        }
        link = link.nextSub;
      }
      return;
    } catch (error) {
      recordRoundError(error);
      link = link!.nextSub;
    }
  }
}

/**
 * Settles the queues: deps first (so every computed is current before any
 * multi-source subscriber runs), then subscribers; work they cause joins
 * the same loop.
 */
function drain(): void {
  for (;;) {
    try {
      drainSteps();
      return;
    } catch (error) {
      // The failing step already left the queue: continue with the rest.
      recordRoundError(error);
    }
  }
}

function drainSteps(): void {
  for (;;) {
    const dep = depHead;
    if (dep !== null) {
      depHead = dep.nextQueued;
      if (depHead === null) {
        depTail = null;
      }
      dep.nextQueued = null;
      const flags = dep.flags;
      dep.flags = flags & ~QUEUED;
      if ((flags & COMPUTED) !== 0) {
        const node = dep as Computed;
        if (node.subs === null) {
          continue;
        }
        if ((node.flags & DIRTY) !== 0) {
          refreshComputed(node);
        }
        // Equality cut-off: an unchanged computed wakes nobody.
        if (node.version === node.announced) {
          continue;
        }
        node.announced = node.version;
      }
      walk(dep);
      continue;
    }
    const sub = subHead;
    if (sub === null) {
      return;
    }
    subHead = sub.nextQueued;
    if (subHead === null) {
      subTail = null;
    }
    sub.nextQueued = null;
    const flags = sub.flags;
    sub.flags = flags & ~QUEUED;
    if ((flags & ACTIVE) !== 0) {
      sub.fn!();
    }
  }
}

/** A dep changed: announce it now, or queue it once while batching. */
function notify(dep: Dep): void {
  if (dep.subs === null) {
    return;
  }
  if (batchDepth > 0 || isFlushing) {
    const flags = dep.flags;
    if ((flags & QUEUED) === 0) {
      dep.flags = flags | QUEUED;
      enqueueDep(dep);
    }
    return;
  }
  isFlushing = true;
  try {
    walk(dep);
    if (depHead !== null || subHead !== null) {
      drain();
    }
  } finally {
    isFlushing = false;
  }
  rethrowRoundError();
}

/**
 * Announces `dep` from inside a running walk or drain (a keyed selector
 * reacting to its source): walked right away as part of the same change.
 * Outside one (a foreign source, or a batch), it takes the normal path.
 */
function announce(dep: Dep): void {
  if (dep.subs === null) {
    return;
  }
  if (isFlushing) {
    walk(dep);
  } else {
    notify(dep);
  }
}

/**
 * Runs `fn` and defers store notifications until the outermost `batch`
 * returns. Each written node is announced once, after every write, so no
 * subscriber sees a half-applied update.
 */
export function batch(fn: () => void): void {
  batchDepth += 1;
  try {
    fn();
  } finally {
    batchDepth -= 1;
    if (
      batchDepth === 0 &&
      !isFlushing &&
      (depHead !== null || subHead !== null)
    ) {
      isFlushing = true;
      try {
        drain();
      } finally {
        isFlushing = false;
      }
      rethrowRoundError();
    }
  }
}

/** Public subscription: one link carrying the listener, plus its release. */
function subscribeDep(dep: Dep, listener: StoreListener): () => void {
  if ((dep.flags & HOOKED) !== 0 && dep.subs === null) {
    watch(dep, dep.flags);
  }
  const tail = dep.subsTail;
  const link: Link = {
    dep,
    sub: null,
    prevSub: tail,
    nextSub: null,
    nextDep: null,
    epoch,
    fn: listener,
  };
  if (tail === null) {
    dep.subs = link;
  } else {
    tail.nextSub = link;
  }
  dep.subsTail = link;
  return () => {
    if (link.fn !== null) {
      detach(link);
    }
  };
}

// --------------------------------------------------
// Subscribers with several deps (useSignals)
// --------------------------------------------------

/** A fresh subscriber for `linkSubscriber` (one per component). */
/**
 * Number of live subscriptions to `source` (listeners, computeds,
 * `useSignals` rows). For tests and debugging, e.g. checking that unmounted
 * components left no subscription behind; not used on hot paths.
 */
export function countSubscribers(source: ReadonlySignal<unknown>): number {
  if ((source as Partial<Dep>).subsTail === undefined) {
    return 0;
  }
  let count = 0;
  for (
    let link = (source as unknown as Dep).subs;
    link !== null;
    link = link.nextSub
  ) {
    if (link.fn !== null || link.sub !== null) {
      count += 1;
    }
  }
  return count;
}

export function createSubscriber(): Subscriber {
  return { deps: null, depsTail: null, flags: 0, nextQueued: null, fn: null };
}

/**
 * Subscribes `sub` to every source with `listener`: one link per source, in
 * both lists, no handles array and no closure per source. Replaces earlier
 * links. The listener runs at most once per round, whichever sources
 * changed, after every computed it reads has settled.
 */
export function linkSubscriber(
  sub: Subscriber,
  sources: readonly ReadonlySignal<unknown>[],
  listener: StoreListener
): void {
  releaseSubscriber(sub);
  sub.fn = listener;
  sub.flags = (sub.flags & QUEUED) | ACTIVE;
  for (let i = 0; i < sources.length; i++) {
    attach(depOf(sources[i]!), sub);
  }
}

/** Unsubscribes `sub` from every source. Idempotent. */
export function unlinkSubscriber(sub: Subscriber): void {
  releaseSubscriber(sub);
}

// --------------------------------------------------
// Signals
// --------------------------------------------------

/**
 * A writable value: `get`, `set` (value or updater; `Object.is`-equal
 * writes notify nobody) and `subscribe`.
 */
export function signal<T>(initialValue: T): Signal<T> {
  let state = initialValue;

  const store: Signal<T> & Dep = {
    subs: null,
    subsTail: null,
    flags: 0,
    nextQueued: null,
    get: () => state,
    set: (next) => {
      const value =
        typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
      if (is(value, state)) {
        return;
      }
      state = value;
      if (store.subs !== null) {
        notify(store);
      }
    },
    subscribe: (listener) => subscribeDep(store, listener),
  };
  return store;
}

// --------------------------------------------------
// Computed (pull side)
// --------------------------------------------------

function createComputed(
  sources: readonly ReadonlySignal<unknown>[],
  compute: (...values: unknown[]) => unknown
): Computed {
  const node: Computed = {
    subs: null,
    subsTail: null,
    flags: COMPUTED,
    nextQueued: null,
    deps: null,
    depsTail: null,
    version: 0,
    announced: 0,
    sources,
    inputs: new Array<unknown>(sources.length),
    hasValue: false,
    value: undefined,
    compute,
    get: () => {
      // Observed and clean: the cached value is current. Otherwise (marked,
      // or nobody observes it so nothing marks it) check the inputs.
      if (node.subs === null || (node.flags & DIRTY) !== 0) {
        refreshComputed(node);
      }
      return node.value;
    },
    subscribe: (listener) => subscribeDep(node, listener),
  };
  return node;
}

/**
 * Recomputes when an input value changed. Inputs are read first, so a
 * computed input refreshes itself before this one: dependencies resolve
 * before dependents without a sort. A result `Object.is`-equal to the last
 * one keeps the old value and version, so subscribers are not woken.
 */
function refreshComputed(node: Computed): void {
  node.flags &= ~DIRTY;
  const sources = node.sources;
  const inputs = node.inputs;
  let changed = !node.hasValue;
  for (let i = 0; i < sources.length; i++) {
    const value = sources[i]!.get();
    if (!is(value, inputs[i])) {
      inputs[i] = value;
      changed = true;
    }
  }
  if (!changed) {
    return;
  }
  // Direct calls for 1 and 2 sources (nearly every computed); `apply` with
  // the owned array beyond that (spread runs the iterator protocol on
  // Hermes, and `apply` costs a native call per recompute).
  const compute = node.compute;
  const count = sources.length;
  let value: unknown;
  try {
    value =
      count === 1
        ? compute(inputs[0])
        : count === 2
          ? compute(inputs[0], inputs[1])
          : compute.apply(undefined, inputs);
  } catch (error) {
    // The inputs were already stored: forget the value, so the next read
    // recomputes (and throws again for the same inputs) instead of
    // returning the result of older inputs.
    node.hasValue = false;
    node.flags |= DIRTY;
    throw error;
  }
  if (!node.hasValue || !is(value, node.value)) {
    node.value = value;
    node.version += 1;
  }
  node.hasValue = true;
}

/**
 * A lazy value derived from an explicit list of sources:
 *
 *     const total = computed([price, quantity], (p, q) => p * q);
 *
 * Dependencies are declared, not tracked: `fn` receives the source values
 * in order and runs only when read after one of them changed. Subscribers
 * are woken only when the result changes (`Object.is`), so a computed that
 * recalculates to the same value stops propagation there.
 */
export function computed<const S extends readonly ReadonlySignal<any>[], R>(
  sources: S,
  fn: (...values: SignalValues<S>) => R
): ReadonlySignal<R> {
  return createComputed(
    sources as readonly ReadonlySignal<unknown>[],
    fn as (...values: unknown[]) => unknown
  ) as unknown as ReadonlySignal<R>;
}

// --------------------------------------------------
// Effects
// --------------------------------------------------

/**
 * Runs `fn` with the current source values now, and again whenever one of
 * them changes: once per round, after every computed it reads has settled.
 * `fn` may return a cleanup, called before the next run and on dispose.
 *
 *     const dispose = effect([selected], (index) => {
 *       list.scrollToIndex(index);
 *     });
 *
 * Returns the dispose function. In components, prefer `useSignalEffect`.
 */
export function effect<const S extends readonly ReadonlySignal<any>[]>(
  sources: S,
  fn: (...values: SignalValues<S>) => void | (() => void)
): () => void {
  const sub = createSubscriber();
  const values = new Array<unknown>(sources.length);
  const run = fn as (...values: unknown[]) => void | (() => void);
  let cleanup: void | (() => void);
  const execute = () => {
    for (let i = 0; i < sources.length; i++) {
      values[i] = sources[i]!.get();
    }
    if (typeof cleanup === 'function') {
      cleanup();
    }
    cleanup = run.apply(undefined, values);
  };
  linkSubscriber(sub, sources as readonly ReadonlySignal<unknown>[], execute);
  execute();
  return () => {
    unlinkSubscriber(sub);
    const last = cleanup;
    cleanup = undefined;
    if (typeof last === 'function') {
      last();
    }
  };
}

// --------------------------------------------------
// Selection
// --------------------------------------------------

export type EqualityFn<S> = (a: S, b: S) => boolean;

/**
 * Builds the snapshot getter behind `useSignal`: applies `selector` to
 * the store's value, recomputes only when that value changes, and keeps the
 * previous selection when the new one is equal by `isEqual`. Returning the
 * previous reference is what makes React skip the re-render.
 *
 * `getPrevious` exposes the selection from the last render, so a getter
 * rebuilt for a new (e.g. inline) selector still returns an equal previous
 * value instead of a fresh reference.
 */
export function createSelectionGetter<T, S>(
  getState: () => T,
  selector: (state: T) => S,
  isEqual: EqualityFn<S>,
  getPrevious: () => { value: S } | null
): () => S {
  let hasMemo = false;
  let memoState: T;
  let memoSelection: S;

  return () => {
    const state = getState();
    if (hasMemo && is(state, memoState)) {
      return memoSelection;
    }
    const nextSelection = selector(state);
    // Hot path (every store change, per subscribed component): compare with
    // the memoized selection directly. Allocating a `{ value }` wrapper here
    // costs one object per subscriber per change on Hermes.
    if (hasMemo) {
      memoState = state;
      if (!isEqual(memoSelection, nextSelection)) {
        memoSelection = nextSelection;
      }
      return memoSelection;
    }
    // First call of this getter (a new, e.g. inline, selector): reuse the
    // previous render's selection when it is equal.
    const previous = getPrevious();
    hasMemo = true;
    memoState = state;
    memoSelection =
      previous !== null && isEqual(previous.value, nextSelection)
        ? previous.value
        : nextSelection;
    return memoSelection;
  };
}

/**
 * Shallow equality for selectors that return plain objects or arrays.
 */
export function shallowEqual<S>(a: S, b: S): boolean {
  if (is(a, b)) {
    return true;
  }
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null
  ) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  // Index loop: `for…of` runs the iterator protocol on Hermes.
  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i]!;
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      !is(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key]
      )
    ) {
      return false;
    }
  }
  return true;
}

// --------------------------------------------------
// Per-key tables
// --------------------------------------------------

/**
 * Keys `0 <= key < DENSE_KEYS` (list rows, wheel items) index a plain array;
 * other keys (strings, Julian days) use a `Map`. An array slot read is one
 * indexed load on Hermes, a `Map` lookup hashes the key.
 */
const DENSE_KEYS = 16384;

/** Per-key nodes: a dense array for small integer keys, a `Map` otherwise. */
type KeyTable<K, E> = { dense: Array<E | undefined>; sparse: Map<K, E> | null };

const createTable = <K, E>(): KeyTable<K, E> => ({ dense: [], sparse: null });

function tableGet<K, E>(table: KeyTable<K, E>, key: K): E | undefined {
  if (
    typeof key === 'number' &&
    key >>> 0 === key &&
    (key as number) < DENSE_KEYS
  ) {
    return table.dense[key as number];
  }
  const sparse = table.sparse;
  return sparse === null ? undefined : sparse.get(key);
}

function tableSet<K, E>(table: KeyTable<K, E>, key: K, entry: E): void {
  if (
    typeof key === 'number' &&
    key >>> 0 === key &&
    (key as number) < DENSE_KEYS
  ) {
    table.dense[key as number] = entry;
    return;
  }
  let sparse = table.sparse;
  if (sparse === null) {
    sparse = new Map();
    table.sparse = sparse;
  }
  sparse.set(key, entry);
}

// --------------------------------------------------
// Cells
// --------------------------------------------------

/**
 * Many independent values addressed by key (one per list item, form field,
 * calendar day...). See {@link keyedSignal}.
 */
export interface KeyedSignal<K, V> {
  /** The value of `key` (its initial value until first set). */
  get: (key: K) => V;
  /**
   * Replaces the value of `key`, or derives it from the current one, and
   * notifies the subscribers of that key only. `Object.is`-equal writes
   * notify nobody.
   */
  set: (key: K, next: V | ((prev: V) => V)) => void;
  /** Registers a listener for `key`. Returns the unsubscribe function. */
  subscribe: (key: K, listener: StoreListener) => () => void;
  /** A store view of one key, cached per key (stable identity). */
  at: (key: K) => KeySource<V>;
}

/**
 * A source with stable bound `get`/`subscribe` functions for
 * `useSyncExternalStore` (which calls them unbound). Created lazily, once
 * per source, only for the per-key hooks; `useSignals` calls the methods.
 */
export type BoundSource<V> = {
  get: () => V;
  subscribe: (listener: StoreListener) => () => void;
};

/** A per-key source: a `ReadonlySignal` with a lazily bound pair. */
export interface KeySource<V> extends ReadonlySignal<V> {
  /** Cached bound functions (internal; see {@link boundSource}). */
  bound: BoundSource<V> | null;
}

/** The bound `get`/`subscribe` of `source`, created once and cached. */
export function boundSource<V>(source: KeySource<V>): BoundSource<V> {
  let bound = source.bound;
  if (bound === null) {
    bound = {
      get: () => source.get(),
      subscribe: (listener) => source.subscribe(listener),
    };
    source.bound = bound;
  }
  return bound;
}

/**
 * One key of a cell store: a graph node holding its value, and its own
 * store view (`get`/`subscribe` are prototype methods). One object per key,
 * no closures. Fields are assigned in the constructor (`declare`d, no class
 * field initializers: on Hermes those run as an extra function per
 * construction).
 */
class Cell<V> implements Dep, KeySource<V> {
  subs: Link | null;
  subsTail: Link | null;
  flags: number;
  nextQueued: Dep | null;
  value: V;
  bound: BoundSource<V> | null;

  constructor(value: V) {
    this.subs = null;
    this.subsTail = null;
    this.flags = 0;
    this.nextQueued = null;
    this.value = value;
    this.bound = null;
  }

  get(): V {
    return this.value;
  }

  subscribe(listener: StoreListener): () => void {
    return subscribeDep(this, listener);
  }
}

/**
 * One cell per key: a write to a key wakes only that key's subscribers, so
 * its cost does not grow with the number of keys (the per-item atoms of
 * reatom/jotai, Legend-State's per-node observables). Use it for
 * record-shaped state whose entries change independently, such as per-row
 * flags; use {@link keyedSelector} for "which key is selected".
 *
 * A key's cell is created on first access with `initial(key)` and kept, so
 * `get` returns a stable value for `useSyncExternalStore` and `at(key)` a
 * stable source.
 */
export function keyedSignal<K, V>(initial: (key: K) => V): KeyedSignal<K, V> {
  const cells = createTable<K, Cell<V>>();

  const cellOf = (key: K): Cell<V> => {
    let cell = tableGet(cells, key);
    if (cell === undefined) {
      cell = new Cell(initial(key));
      tableSet(cells, key, cell);
    }
    return cell;
  };

  return {
    get: (key) => cellOf(key).value,
    at: cellOf,
    set: (key, next) => {
      const cell = cellOf(key);
      const value =
        typeof next === 'function'
          ? (next as (prev: V) => V)(cell.value)
          : next;
      if (is(value, cell.value)) {
        return;
      }
      cell.value = value;
      if (cell.subs !== null) {
        notify(cell);
      }
    },
    subscribe: (key, listener) => subscribeDep(cellOf(key), listener),
  };
}

// --------------------------------------------------
// Subscriptions outside React
// --------------------------------------------------

/**
 * Calls `listener` when the selected slice of a store changes. The
 * non-React counterpart of `useSignalEffect`: the previous slice is read at
 * subscribe time, so the listener fires only for later changes.
 *
 * @returns The unsubscribe function.
 */
export function subscribeSelection<T, S>(
  store: ReadonlySignal<T>,
  selector: (state: T) => S,
  listener: (next: S, previous: S) => void,
  isEqual: EqualityFn<S> = is
): () => void {
  let previous = selector(store.get());
  return store.subscribe(() => {
    const next = selector(store.get());
    if (isEqual(previous, next)) {
      return;
    }
    const last = previous;
    previous = next;
    listener(next, last);
  });
}

/**
 * Ties an unsubscribe function to an optional `AbortSignal`, the pattern of
 * `addEventListener(type, fn, { signal })`. Returns an idempotent
 * unsubscribe that also stops listening to the signal, so a long-lived
 * controller does not keep the subscription alive.
 *
 * - `signal` already aborted: unsubscribes at once.
 * - `signal` aborts later: unsubscribes, once.
 *
 * Every public `subscribe` (component refs) goes through it, so both
 * `return ref.subscribe(...)` in an effect and a shared
 * `AbortController` work.
 */
export function bindAbortSignal(
  unsubscribe: () => void,
  abortSignal?: AbortSignal
): () => void {
  let isSubscribed = true;
  const release = () => {
    if (!isSubscribed) {
      return;
    }
    isSubscribed = false;
    abortSignal?.removeEventListener('abort', release);
    unsubscribe();
  };
  if (abortSignal !== undefined) {
    if (abortSignal.aborted) {
      release();
    } else {
      abortSignal.addEventListener('abort', release);
    }
  }
  return release;
}

// --------------------------------------------------
// Keyed selection
// --------------------------------------------------

/**
 * "Is `key` the selected one?" for many keys at once, e.g. one per list
 * row. See {@link keyedSelector}.
 */
export interface KeyedSelector<K> {
  /** Whether `key` is the selected key in the current source state. */
  isSelected: (key: K) => boolean;
  /**
   * Registers a listener for `key`. It runs only when `key` becomes
   * selected or stops being selected. Returns the unsubscribe function.
   */
  subscribe: (key: K, listener: StoreListener) => () => void;
  /** A store view of "is `key` selected", cached per key. */
  at: (key: K) => KeySource<boolean>;
}

/** Counts a keyed selector's observed entries (see `watch`). */
type SelectionOwner<K> = {
  count: number;
  /** First entry observed: follow the source. */
  activate: () => void;
  /** Last entry released: stop following it. */
  deactivate: () => void;
  isSelected: (key: K) => boolean;
};

/** One key of a keyed selector: a graph node for "is this key selected". */
class SelectionEntry<K> implements Dep, KeySource<boolean> {
  subs: Link | null;
  subsTail: Link | null;
  flags: number;
  nextQueued: Dep | null;
  bound: BoundSource<boolean> | null;
  key: K;
  owner: SelectionOwner<K>;

  constructor(key: K, owner: SelectionOwner<K>) {
    this.subs = null;
    this.subsTail = null;
    this.flags = SELECTION;
    this.nextQueued = null;
    this.bound = null;
    this.key = key;
    this.owner = owner;
  }

  get(): boolean {
    return this.owner.isSelected(this.key);
  }

  subscribe(listener: StoreListener): () => void {
    return subscribeDep(this, listener);
  }
}

/**
 * Keyed selection over a store (the `createSelector` pattern from Solid,
 * the per-key listeners of Legend-State). Each key is a graph node; a
 * change of the selected key marks only the previous and the next key's
 * node, so the cost per change does not grow with the number of subscribed
 * keys (a computed per row would mark every row).
 *
 * Follows `source` while at least one key is observed.
 */
export function keyedSelector<T, K>(
  source: ReadonlySignal<T>,
  getKey: (state: T) => K
): KeyedSelector<K> {
  /** Kept per key (like cells), so `at(key)` keeps its identity. */
  const entries = createTable<K, SelectionEntry<K>>();
  let selectedKey: K;
  let unsubscribeSource: (() => void) | null = null;

  const handleSourceChange = () => {
    const nextKey = getKey(source.get());
    if (is(nextKey, selectedKey)) {
      return;
    }
    const previous = tableGet(entries, selectedKey);
    selectedKey = nextKey;
    const next = tableGet(entries, nextKey);
    // Runs inside the source's walk (or drain): announce both keys right
    // away, as part of the same change. Writes their listeners make are
    // queued as usual.
    if (previous !== undefined) {
      announce(previous);
    }
    if (next !== undefined) {
      announce(next);
    }
  };

  const owner: SelectionOwner<K> = {
    count: 0,
    activate: () => {
      selectedKey = getKey(source.get());
      unsubscribeSource = source.subscribe(handleSourceChange);
    },
    deactivate: () => {
      const release = unsubscribeSource;
      unsubscribeSource = null;
      release?.();
    },
    isSelected: (key) => is(getKey(source.get()), key),
  };

  const entryOf = (key: K): SelectionEntry<K> => {
    let entry = tableGet(entries, key);
    if (entry === undefined) {
      entry = new SelectionEntry(key, owner);
      tableSet(entries, key, entry);
    }
    return entry;
  };

  return {
    isSelected: owner.isSelected,
    subscribe: (key, listener) => subscribeDep(entryOf(key), listener),
    at: entryOf,
  };
}

// --------------------------------------------------
// Keyed values
// --------------------------------------------------

/**
 * The keys a source change may have affected, as returned by the
 * `changedKeys` of {@link keyedComputed}:
 *
 * - an iterable of keys (e.g. the previous and the next selected day);
 * - a predicate, for sets that are cheaper to test than to list (e.g. "every
 *   day before the new minimum"): it is tested against the observed keys
 *   only;
 * - `'all'`, when every key may have changed.
 *
 * Keys outside the result are trusted to be unchanged: their selector is
 * not run and their listeners are not called.
 */
export type ChangedKeys<K> = 'all' | Iterable<K> | ((key: K) => boolean);

/**
 * A value per key (e.g. the state flags of one day) read from one store.
 * See {@link keyedComputed}.
 */
export interface KeyedComputed<K, V> {
  /** The value of `key` in the current source state. */
  get: (key: K) => V;
  /**
   * Registers a listener for `key`. It runs only when the value of `key`
   * changes by `isEqual`. Returns the unsubscribe function.
   */
  subscribe: (key: K, listener: StoreListener) => () => void;
  /** A store view of one key's value, cached per key. */
  at: (key: K) => KeySource<V>;
}

type ValueOwner<K, V> = {
  read: (entry: ValueEntry<K, V>) => V;
  watch: (entry: ValueEntry<K, V>) => void;
  unwatch: (entry: ValueEntry<K, V>) => void;
};

/**
 * One key of a keyed value selector: a graph node, an element of the
 * selector's intrusive list of observed keys, and its own read cache.
 */
class ValueEntry<K, V> implements Dep, KeySource<V> {
  subs: Link | null;
  subsTail: Link | null;
  flags: number;
  nextQueued: Dep | null;
  bound: BoundSource<V> | null;
  key: K;
  owner: ValueOwner<K, V>;
  /** The value for the selector's synced state (valid while observed). */
  value: V;
  /** Observed keys (intrusive, doubly linked). */
  prevWatched: ValueEntry<K, V> | null;
  nextWatched: ValueEntry<K, V> | null;
  /** Source change this entry was last refreshed in (dedupes keys). */
  stamp: number;
  nextChanged: ValueEntry<K, V> | null;
  /** Last value read while unobserved, and the state it was read for. */
  hasRead: boolean;
  readState: unknown;
  readValue: V;

  constructor(key: K, owner: ValueOwner<K, V>) {
    this.subs = null;
    this.subsTail = null;
    this.flags = KEYED_VALUE;
    this.nextQueued = null;
    this.bound = null;
    this.key = key;
    this.owner = owner;
    this.value = undefined as V;
    this.prevWatched = null;
    this.nextWatched = null;
    this.stamp = 0;
    this.nextChanged = null;
    this.hasRead = false;
    this.readState = undefined;
    this.readValue = undefined as V;
  }

  get(): V {
    return this.owner.read(this);
  }

  subscribe(listener: StoreListener): () => void {
    return subscribeDep(this, listener);
  }
}

/**
 * Per-key values over a store, generalizing {@link keyedSelector}
 * from "is `key` the selected one" to any value per key.
 *
 * On a source change, `changedKeys(previous, next)` names the keys that may
 * have changed. Only those of them that are observed are recomputed with
 * `select`, and only those whose value changed by `isEqual` are marked in
 * the graph. The cost of a change therefore follows the number of affected
 * keys, not the number of subscribed keys; a key outside `changedKeys`
 * costs nothing.
 *
 * `changedKeys` must name every key whose value can differ between the two
 * states (a superset is fine, it only costs selector calls). Values are
 * cached per observed key, so `get` during render does not re-run `select`
 * for a key that did not change.
 *
 * Follows `source` while at least one key is observed.
 */
export function keyedComputed<T, K, V>(
  source: ReadonlySignal<T>,
  select: (state: T, key: K) => V,
  changedKeys: (previous: T, next: T) => ChangedKeys<K>,
  isEqual: EqualityFn<V> = is
): KeyedComputed<K, V> {
  const entries = createTable<K, ValueEntry<K, V>>();
  /** Observed entries (intrusive list): `'all'` and predicates walk it. */
  let watchedHead: ValueEntry<K, V> | null = null;
  /** The state every observed entry's `value` was computed for. */
  let syncedState: T;
  let unsubscribeSource: (() => void) | null = null;
  let round = 0;
  /** Entries whose value changed in this round, in visit order. */
  let changedHead: ValueEntry<K, V> | null = null;
  let changedTail: ValueEntry<K, V> | null = null;

  /** The value of `entry` for `state`, reusing a read of the same state. */
  const valueFor = (entry: ValueEntry<K, V>, state: T): V =>
    entry.hasRead && is(entry.readState, state)
      ? entry.readValue
      : select(state, entry.key);

  const refresh = (entry: ValueEntry<K, V>, state: T) => {
    if (entry.stamp === round) {
      return;
    }
    entry.stamp = round;
    const value = valueFor(entry, state);
    if (!isEqual(entry.value, value)) {
      entry.value = value;
      entry.nextChanged = null;
      if (changedTail === null) {
        changedHead = entry;
      } else {
        changedTail.nextChanged = entry;
      }
      changedTail = entry;
    }
  };

  const handleSourceChange = () => {
    const next = source.get();
    if (is(next, syncedState)) {
      return;
    }
    const previous = syncedState;
    syncedState = next;
    round += 1;
    const candidates = changedKeys(previous, next);
    if (candidates === 'all') {
      for (let e = watchedHead; e !== null; e = e.nextWatched) {
        refresh(e, next);
      }
    } else if (typeof candidates === 'function') {
      for (let e = watchedHead; e !== null; e = e.nextWatched) {
        if (candidates(e.key)) {
          refresh(e, next);
        }
      }
    } else if (Array.isArray(candidates)) {
      // Arrays (the common case) take an index loop: `for…of` runs the
      // iterator protocol on Hermes.
      for (let i = 0; i < candidates.length; i++) {
        const entry = tableGet(entries, candidates[i] as K);
        if (entry !== undefined && entry.subs !== null) {
          refresh(entry, next);
        }
      }
    } else {
      for (const key of candidates) {
        const entry = tableGet(entries, key);
        if (entry !== undefined && entry.subs !== null) {
          refresh(entry, next);
        }
      }
    }
    // Announce after every value is updated, so a listener that reads
    // other keys sees the new state everywhere.
    let entry = changedHead;
    changedHead = null;
    changedTail = null;
    // Runs inside the source's walk (or drain), like the keyed selector.
    while (entry !== null) {
      const nextChanged: ValueEntry<K, V> | null = entry.nextChanged;
      entry.nextChanged = null;
      announce(entry);
      entry = nextChanged;
    }
  };

  const owner: ValueOwner<K, V> = {
    read: (entry) => {
      const state = source.get();
      if (
        entry.subs !== null &&
        unsubscribeSource !== null &&
        is(state, syncedState)
      ) {
        return entry.value;
      }
      // Not observed yet (read during render, subscribed in an effect), or
      // read before this selector saw the change (another subscriber of the
      // source re-rendered first): cache by state.
      if (!entry.hasRead || !is(entry.readState, state)) {
        entry.readValue = select(state, entry.key);
        entry.readState = state;
        entry.hasRead = true;
      }
      return entry.readValue;
    },
    watch: (entry) => {
      if (unsubscribeSource === null) {
        syncedState = source.get();
        unsubscribeSource = source.subscribe(handleSourceChange);
      }
      entry.value = valueFor(entry, syncedState);
      entry.stamp = round;
      entry.prevWatched = null;
      entry.nextWatched = watchedHead;
      if (watchedHead !== null) {
        watchedHead.prevWatched = entry;
      }
      watchedHead = entry;
    },
    unwatch: (entry) => {
      const prev = entry.prevWatched;
      const next = entry.nextWatched;
      if (prev === null) {
        watchedHead = next;
      } else {
        prev.nextWatched = next;
      }
      if (next !== null) {
        next.prevWatched = prev;
      }
      entry.prevWatched = null;
      entry.nextWatched = null;
      if (watchedHead === null) {
        const release = unsubscribeSource;
        unsubscribeSource = null;
        release?.();
      }
    },
  };

  const entryOf = (key: K): ValueEntry<K, V> => {
    let entry = tableGet(entries, key);
    if (entry === undefined) {
      entry = new ValueEntry(key, owner);
      tableSet(entries, key, entry);
    }
    return entry;
  };

  return {
    get: (key) => owner.read(entryOf(key)),
    subscribe: (key, listener) => subscribeDep(entryOf(key), listener),
    at: entryOf,
  };
}
