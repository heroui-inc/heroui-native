// Standalone Hermes experiment. Methods require a receiver; the listener
// link doubles as its own disposable, not a callable unsubscribe closure.
export interface Subscription {
  dispose(this: Subscription): void;
}

type Listener<T> = (this: void, value: T) => void;
type Selector<T> = (this: void) => T;
type Equal<T> = (a: T, b: T) => boolean;

export interface Source<T> {
  get(this: Source<T>): T;
  peek(this: Source<T>): T;
  // No initial emission. Deliver the published value without requiring each
  // observer to do another tracked read.
  subscribe(this: Source<T>, fn: Listener<T>): Subscription;
  // Reuse one function across many listeners instead of closing over each id.
  subscribe<C>(
    this: Source<T>,
    fn: (this: void, value: T, context: C) => void,
    context: C
  ): Subscription;
}

export interface Cell<T> extends Source<T> {
  /** Functions are always updaters. To store a callback, use set(() => callback). */
  set(
    this: Cell<T>,
    next: Exclude<T, (...args: never[]) => unknown> | ((previous: T) => T)
  ): void;
}

type InlineDelivery = (this: void, value: unknown, slot: number) => void;

interface Node {
  value: unknown;
  peek(): unknown;
  // Only an indexed owner can use the inline (delivery, slot) pair.
  subs: Link | InlineDelivery | null;
  subsTail: Link | number | null;
  nextQueued: Node | null;
  derived?: true;
}

interface Derived extends Node {
  derived: true;
  select: Selector<unknown>;
  equal: Equal<unknown>;
  published: unknown;
  checkedLow: number;
  checkedBase: number;
  running: boolean;
  deps: Edge | null;
  cursor: Edge | null;
  tail: Edge | null;
  extra: unknown[] | null;
  changed: boolean;
  used: number;
  marks: WeakMap<Node, number> | null;
  pass: number;
  indexing: boolean;
}

interface Link {
  dep: Node | null;
  prevSub: Link | null;
  nextSub: Link | null;
  fn: ((this: void, value: unknown, context?: unknown) => void) | null;
  context?: unknown;
}

// Each dependency owns its last input even when its selector is detached.
// Observing the selector simply threads these same edges into the graph.
interface Edge extends Link {
  dep: Node;
  sub: Derived;
  input: unknown;
  nextDep: Edge | null;
}

// A render may be interrupted or discarded. Record its reads without
// linking them into the graph until the owner commits that render.
interface Draft {
  derived: false;
  reads: unknown[];
}

const is = Object.is;
const INLINE = 8;
let active: Derived | Draft | null = null;
let revision = 0;

// Above 2^18, compact Hermes can box consecutive revision numbers stored
// in object properties. Keep the low bits small and the base aligned.
// Compare the full stamp so even long-detached computations stay correct.
// eslint-disable-next-line no-bitwise -- mask for the low revision bits
const REVISION_MASK = (1 << 18) - 1;
function stamp(node: Derived, version: number) {
  // eslint-disable-next-line no-bitwise -- extract only the low bits, preserving the high part by subtraction
  const low = version & REVISION_MASK;
  node.checkedLow = low;
  node.checkedBase = version - low;
}

function checkedAt(node: Derived) {
  return node.checkedBase + node.checkedLow;
}

let failedAt = -1;
let depth = 0;
let flushing = false;
let head: Node | null = null;
let tail: Node | null = null;
let walking: Link | null = null;
// Reentrant writes queue, so there is only one active walk. Remember its
// original tail here instead of storing a generation on every subscription.
let walkEnd: Link | null = null;

export function untracked<T>(fn: Selector<T>): T {
  const outer = active;
  active = null;
  try {
    return fn();
  } finally {
    active = outer;
  }
}

function append(node: Derived, dep: Node, input: unknown): Edge {
  const edge: Edge = {
    dep,
    prevSub: null,
    nextSub: null,
    fn: null,
    sub: node,
    input,
    nextDep: null,
  };
  if (node.tail) node.tail.nextDep = edge;
  else node.deps = edge;
  return edge;
}

function attach(dep: Node, link: Link) {
  if (!dep.subs && dep.derived) {
    const node = dep as Derived;
    validate(node);
    node.published = node.value;
    const extra = node.extra;
    if (extra) {
      for (let i = 0; i < extra.length; i += 2) {
        node.tail = append(node, extra[i] as Node, extra[i + 1]);
      }
      node.extra = null;
    }
    for (let edge = node.deps; edge; edge = edge.nextDep) {
      attach(edge.dep, edge);
    }
  }
  let previous = dep.subsTail;
  if (typeof previous === 'number') {
    const fn = dep.subs;
    if (typeof fn !== 'function') throw new Error('Missing inline delivery');
    // The inline listener stays first until its owner removes it, so that
    // owner can still unlink it via the source even after promotion.
    previous = {
      dep,
      prevSub: null,
      nextSub: null,
      fn: fn as Link['fn'],
      context: previous,
    };
    dep.subs = previous;
  }
  link.prevSub = previous;
  if (previous) previous.nextSub = link;
  else dep.subs = link;
  dep.subsTail = link;
}

function detach(link: Link) {
  const dep = link.dep;
  if (!dep) return;
  const prev = link.prevSub;
  const next = link.nextSub;
  // The tail may be removed after new listeners have already been appended.
  // Stop at the preceding survivor, never at a newly attached listener.
  if (walking === link) walking = link === walkEnd ? null : next;
  if (walkEnd === link) walkEnd = prev;
  if (prev) prev.nextSub = next;
  else dep.subs = next;
  if (next) next.prevSub = prev;
  else dep.subsTail = prev;
  link.prevSub = link.nextSub = null;
  if (!dep.subs && dep.derived) {
    const node = dep as Derived;
    node.published = undefined;
    for (let edge = node.deps; edge; edge = edge.nextDep) {
      detach(edge);
    }
  }
}

const disposable = {
  dispose(this: Link) {
    const dep = this.dep;
    if (!dep) return;
    if (dep.subs === dep.subsTail && !dep.derived && walking !== this) {
      dep.subs = dep.subsTail = null;
    } else detach(this);
    this.dep = this.fn = null;
    this.context = undefined;
  },
};

function subscribe(
  this: Node,
  fn: Listener<unknown>,
  context?: unknown
): Subscription {
  const link = {
    __proto__: disposable,
    dep: this,
    prevSub: null,
    nextSub: null,
    fn,
    context,
  };
  if (!this.subs && !this.derived) this.subs = this.subsTail = link;
  else attach(this, link);
  return link as typeof link & Subscription;
}

// Private indexed-owner protocol. Each returned token must be consumed once.
// Computeds, busy cells and foreign implementations keep ordinary handles.
export type IndexedToken = Source<unknown> | Subscription;

export function attachIndexed<T>(
  source: Source<T>,
  fn: (this: void, value: T, slot: number) => void,
  slot: number
): IndexedToken {
  const node = source as Source<T> & Node;
  if (
    !node.subs &&
    !node.derived &&
    is(source.subscribe, subscribe) &&
    !('dispose' in source)
  ) {
    node.subs = fn as InlineDelivery;
    node.subsTail = slot;
    return source;
  }
  return source.subscribe(fn, slot);
}

export function detachIndexed(token: IndexedToken) {
  if ('dispose' in token) {
    token.dispose();
    return;
  }
  const node = token as Source<unknown> & Node;
  const first = node.subs;
  if (typeof first === 'function') node.subs = node.subsTail = null;
  else if (first) detach(first);
}

function enqueue(node: Node) {
  // Every queued node except the tail has a successor.
  if (node.nextQueued || node === tail) return;
  if (tail) tail.nextQueued = node;
  else head = node;
  tail = node;
}

// A direct write can skip input comparison. Batched or reentrant writes
// may revert before delivery, and must validate against the saved inputs.
function flush(first: Node | null) {
  const direct = first ? revision : -1;
  let error: unknown;
  let failed = false;
  flushing = true;
  try {
    let node = first;
    for (;;) {
      if (!node) {
        if (!head) break;
        node = head;
        head = node.nextQueued;
        if (!head) tail = null;
        node.nextQueued = null;
        if (!node.subs) {
          node = null;
          continue;
        }
        if (node.derived) {
          const derived = node as Derived;
          node = null;
          try {
            if (direct === revision && checkedAt(derived) === revision - 1) {
              evaluate(derived);
            } else validate(derived);
          } catch (cause) {
            if (!failed) error = cause;
            failed = true;
            continue;
          }
          if (is(derived.value, derived.published)) continue;
          derived.published = derived.value;
          node = derived;
        }
      }
      // Reentrant writes start a new round. Every listener in this round
      // receives the same value, even if a previous listener already wrote.
      // Keyed rows track a revision but deliver the actual record.
      const published = node.derived ? node.value : node.peek();
      if (typeof node.subs === 'function') {
        const deliver = node.subs;
        const slot = node.subsTail as number;
        node = null;
        try {
          deliver(published, slot);
        } catch (cause) {
          if (!failed) error = cause;
          failed = true;
        }
        continue;
      }
      walking = node.subs;
      walkEnd = node.subsTail as Link | null;
      node = null;
      for (;;) {
        try {
          while (walking) {
            const link: Link = walking;
            walking = link === walkEnd ? null : link.nextSub;
            const fn = link.fn;
            if (!fn) enqueue((link as Edge).sub);
            else if (link.context === undefined) fn(published);
            else fn(published, link.context);
          }
          break;
        } catch (cause) {
          if (!failed) error = cause;
          failed = true;
        }
      }
    }
  } finally {
    walking = walkEnd = null;
    flushing = false;
  }
  if (failed) throw error;
}

export function batch(fn: Selector<void>) {
  depth++;
  try {
    fn();
  } finally {
    if (--depth === 0 && !flushing && head) flush(null);
  }
}

function get(this: Node) {
  const value = this.value;
  if (active) collect(active, this, value);
  return value;
}

function peek(this: Node) {
  return this.value;
}

function set(this: Node, next: unknown) {
  const value = typeof next === 'function' ? next(this.value) : next;
  if (is(this.value, value)) return;
  this.value = value;
  revision++;
  if (!this.subs) return;
  if (depth || flushing) enqueue(this);
  else flush(this);
}

// Construction only. Neither the setter nor notification delivery dispatches plugins.
interface Extensible {
  use<Args extends unknown[], Added extends object>(
    extension: (self: this, ...args: Args) => Added,
    ...args: Args
  ): Added extends ReadonlySignal<unknown> ? Added : this & Added;
}

export interface ReadonlySignal<T> extends Source<T>, Extensible {}
export interface Signal<T> extends Cell<T>, ReadonlySignal<T> {}

function use(
  this: object,
  extension: (self: object, ...args: unknown[]) => object,
  ...args: unknown[]
) {
  const result = extension(this, ...args);
  // A projection owns its own publication timing and replaces the chain target.
  if (isSignal(result)) return result;
  const keys = Object.keys(result);
  for (const key of keys) {
    if (key in this) throw new Error('Signal extension cannot replace ' + key);
  }
  for (const key of keys) {
    (this as Record<string, unknown>)[key] = (
      result as Record<string, unknown>
    )[key];
  }
  return this;
}

/** Check a local signal without creating another graph link. */
export function hasSubscribers(source: ReadonlySignal<unknown>): boolean {
  return (source as unknown as Node).subs != null;
}

export function isSignal(value: unknown): value is ReadonlySignal<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return (
    proto === methods || proto === derivedMethods || proto === comparisonMethods
  );
}

const methods = { get, peek, set, subscribe, use };

export function signal<T>(value: T): Signal<T> {
  const cell = {
    __proto__: methods,
    value,
    subs: null,
    subsTail: null,
    nextQueued: null,
  };
  return cell as typeof cell & Signal<T>;
}

// The stable path advances a cursor, with no array, hashing or search.
// Index the consumed prefix only on wide, out-of-order reads.
function duplicate(node: Derived, source: Node) {
  if (node.used < INLINE) {
    for (
      let edge = node.deps;
      edge && edge !== node.cursor;
      edge = edge.nextDep
    ) {
      if (edge.dep === source) return true;
    }
    return false;
  }
  const marks = (node.marks ??= new WeakMap());
  if (!node.indexing) {
    node.indexing = true;
    node.pass++;
    for (
      let edge = node.deps;
      edge && edge !== node.cursor;
      edge = edge.nextDep
    ) {
      marks.set(edge.dep, node.pass);
    }
  }
  if (marks.get(source) === node.pass) return true;
  marks.set(source, node.pass);
  return false;
}

// Find the end of the stable prefix only if we actually need to edit it.
// In the steady state each read writes just the input and the next cursor.
function beginChange(node: Derived) {
  node.changed = true;
  node.tail = null;
  node.used = 0;
  node.indexing = false;
  for (
    let edge = node.deps;
    edge && edge !== node.cursor;
    edge = edge.nextDep
  ) {
    node.tail = edge;
    node.used++;
  }
}

function collect(node: Derived | Draft, dep: Node, input: unknown) {
  if (!node.derived) {
    node.reads.push(dep, input);
    return;
  }
  let edge = node.cursor;
  if (!node.changed) {
    if (edge && edge.dep === dep) {
      edge.input = input;
      node.cursor = edge.nextDep;
      return;
    }
    beginChange(node);
  }
  if (node.used === 1 && node.deps?.dep === dep) return;
  if (node.used > 1 && duplicate(node, dep)) return;
  if (!edge) {
    // A wide, detached selector needs snapshots, not hundreds of live
    // subscription links. Only promote this tail when it is observed.
    if (!node.subs && (node.used === INLINE || node.extra)) {
      const extra = (node.extra ??= []);
      const index = (node.used++ - INLINE) * 2;
      extra[index] = dep;
      extra[index + 1] = input;
      return;
    }
    edge = append(node, dep, input);
    if (node.subs) attach(dep, edge);
  } else if (edge.dep !== dep) {
    const prev = edge.dep;
    if (
      node.subs &&
      prev.subs === prev.subsTail &&
      !dep.subs &&
      !prev.derived &&
      !dep.derived &&
      walking !== edge
    ) {
      prev.subs = prev.subsTail = null;
      edge.dep = dep;
      dep.subs = dep.subsTail = edge;
    } else {
      if (node.subs) detach(edge);
      edge.dep = dep;
      if (node.subs) attach(dep, edge);
    }
  }
  edge.input = input;
  node.tail = edge;
  node.cursor = edge.nextDep;
  node.used++;
}

function evaluate(node: Derived) {
  if (node.running) throw new Error('Signal dependency cycle');
  const outer = active;
  const start = revision;
  active = node;
  node.running = true;
  node.cursor = node.deps;
  node.changed = false;
  try {
    const select = node.select;
    const next = select();
    const equal = node.equal;
    if (equal === is || node.checkedLow < 0 || !equal(node.value, next)) {
      node.value = next;
    }
    stamp(node, start);
  } catch (error) {
    node.checkedLow = -1;
    node.checkedBase = 0;
    // A failed upstream computation may not have notified a live parent.
    failedAt = revision;
    throw error;
  } finally {
    active = outer;
    node.running = false;
    if (node.cursor || node.extra) finishReads(node);
  }
}

function finishReads(node: Derived) {
  if (node.extra) {
    if (!node.changed || node.used <= INLINE) node.extra = null;
    else node.extra.length = (node.used - INLINE) * 2;
  }
  if (!node.cursor) return;
  if (!node.changed) beginChange(node);
  if (node.tail) node.tail.nextDep = null;
  else node.deps = null;
  if (node.subs) {
    for (let edge: Edge | null = node.cursor; edge; edge = edge.nextDep) {
      detach(edge);
    }
  }
  node.cursor = null;
}

function inputsChanged(reads: unknown[]) {
  for (let i = 0; i < reads.length; i += 2) {
    const dep = reads[i] as Node;
    if (dep.derived) validate(dep as Derived);
    if (!is(dep.value, reads[i + 1])) return true;
  }
  return false;
}

function validate(node: Derived) {
  if (checkedAt(node) === revision) return;
  if (node.checkedLow < 0) return evaluate(node);
  for (let edge = node.deps; edge; edge = edge.nextDep) {
    const dep = edge.dep;
    if (dep.derived) validate(dep as Derived);
    if (!is(dep.value, edge.input)) return evaluate(node);
  }
  if (node.extra && inputsChanged(node.extra)) return evaluate(node);
  stamp(node, revision);
}

function snapshot(this: Derived) {
  if (this.running) throw new Error('Signal dependency cycle');
  // An observed graph is kept current by its own edges. Unrelated writes
  // cannot invalidate it. Pull only while detached, unsettled or recovering.
  const checked = checkedAt(this);
  if (
    checked !== revision &&
    (!this.subs || depth || flushing || checked <= failedAt)
  ) {
    validate(this);
  }
  if (active) collect(active, this, this.value);
  return this.value;
}

function peekDerived(this: Derived) {
  const outer = active;
  active = null;
  try {
    return snapshot.call(this);
  } finally {
    active = outer;
  }
}

const derivedMethods = {
  use,
  get: snapshot,
  peek: peekDerived,
  subscribe,
  derived: true,
};

interface Comparison extends Derived, Edge {
  dep: Node & ReadonlySignal<unknown>;
  expected: unknown;
}

// evaluate() makes the selector's owner active before calling it. Sharing
// the selector avoids capturing the source and baseline for each comparison.
function compareValue() {
  const node = active as Comparison;
  return !is(node.dep.get(), node.expected);
}

const comparisonMethods = {
  ...derivedMethods,
  select: compareValue,
  equal: is,
  fn: null,
  nextDep: null,
  extra: null,
  tail: null,
  marks: null,
  used: 0,
  pass: 0,
  indexing: false,
};

function compareSource<T>(source: Source<T>, expected: T) {
  return computed(() => !is(source.get(), expected));
}

// A comparison always reads a single signal, so it can serve as its own
// dependency link. Only attach the link while the result has subscribers.
/** @internal */
export function differsFrom<T>(
  source: Source<T>,
  expected: T
): ReadonlySignal<boolean> {
  if (!isSignal(source)) return compareSource(source, expected);
  const node = {
    __proto__: comparisonMethods,
    dep: source,
    expected,
    value: undefined,
    subs: null,
    subsTail: null,
    nextQueued: null,
    checkedLow: -1,
    checkedBase: 0,
    published: undefined,
    running: false,
    cursor: null,
    changed: false,
    deps: null,
    sub: null,
    prevSub: null,
    nextSub: null,
    input: undefined,
  } as unknown as Comparison;
  node.deps = node;
  node.sub = node;
  return node as unknown as ReadonlySignal<boolean>;
}

export function computed<T>(
  select: Selector<T>,
  equal: Equal<T> = is
): ReadonlySignal<T> {
  const node = {
    __proto__: derivedMethods,
    value: undefined,
    subs: null,
    subsTail: null,
    nextQueued: null,
    select,
    equal,
    published: undefined,
    checkedLow: -1,
    checkedBase: 0,
    running: false,
    deps: null,
    cursor: null,
    tail: null,
    extra: null,
    used: 0,
    changed: false,
    marks: null,
    pass: 0,
    indexing: false,
  };
  return node as typeof node & ReadonlySignal<T>;
}

/** One live computed per observer. Each speculative selector gets its own
 * snapshot, but only a committed selector can replace the live edges. */
export function createTracker<T>(select: Selector<T>, equal: Equal<T> = is) {
  const source = computed(select, equal);
  const node = source as ReadonlySignal<T> & Derived & { value: T };
  const live = { get: () => source.get(), commit: () => {} };
  let spare: Draft | undefined;

  function prepare(next: Selector<T>, compare: Equal<T> = is) {
    if (node.select === next && node.equal === compare) return live;
    // Only recycle committed buffers. A suspended render still owns its reads.
    const draft: Draft = spare ?? { derived: false, reads: [] };
    spare = undefined;
    let checked = -1;
    let value: T;
    let committed = false;

    function getSnapshot() {
      if (committed) return source.get();
      if (
        checked === revision ||
        (checked >= 0 && !inputsChanged(draft.reads))
      ) {
        checked = revision;
        return value;
      }
      const ready = checked >= 0 || node.checkedLow >= 0;
      const previous = checked < 0 ? node.value : value;
      const start = revision;
      const outer = active;
      checked = -1;
      draft.reads.length = 0;
      active = draft;
      try {
        const result = next();
        value =
          ready && compare !== is && compare(previous, result)
            ? previous
            : result;
        checked = start;
        return value;
      } finally {
        active = outer;
      }
    }

    function commit() {
      if (committed) return;
      // A source could have changed between render and the layout effect.
      getSnapshot();
      committed = true;
      node.select = next;
      node.equal = compare as Equal<unknown>;
      node.cursor = node.deps;
      node.changed = false;
      const reads = draft.reads;
      for (let i = 0; i < reads.length; i += 2) {
        collect(node, reads[i] as Node, reads[i + 1]);
      }
      if (node.cursor || node.extra) finishReads(node);
      reads.length = 0;
      spare = draft;
      stamp(node, checked);
      node.published = node.value = value;
    }
    return { get: getSnapshot, commit };
  }

  function listen(listener: () => void) {
    const handle = source.subscribe(listener);
    return () => handle.dispose();
  }

  return { subscribe: listen, prepare };
}

// Unlike a computed, an observed React render must never run in flush() or
// getSnapshot(): the render may call hooks. Capture just its reads instead.
type RenderBinding = {
  deps: Source<unknown>[];
  subscribe: (notify: () => void) => () => void;
};

function sameReads(deps: Source<unknown>[], reads: unknown[]) {
  if (deps.length * 2 !== reads.length) return false;
  for (let i = 0; i < deps.length; i++) {
    if (deps[i] !== reads[i * 2]) return false;
  }
  return true;
}

export function createRenderTracker() {
  let current: RenderBinding | undefined;

  function bind(reads: unknown[]): RenderBinding {
    const deps: Source<unknown>[] = [];
    for (let i = 0; i < reads.length; i += 2) {
      deps.push(reads[i] as Source<unknown>);
    }
    const binding = {
      deps,
      subscribe(notify: () => void) {
        const links: Subscription[] = [];
        let notified = -1;
        function invalidate() {
          // A batch can publish several of this component's dependencies.
          if (notified !== revision) {
            notified = revision;
            notify();
          }
        }
        // Typical rows read only a few fields. Avoid a Set and its iterator
        // per mount, but keep duplicate detection linear for wide renders.
        const seen = deps.length > 16 ? new Set<Source<unknown>>() : null;
        for (let i = 0; i < deps.length; i++) {
          const dep = deps[i];
          if (!dep || (seen ? seen.has(dep) : deps.indexOf(dep) !== i))
            continue;
          seen?.add(dep);
          links.push(dep.subscribe(invalidate));
        }
        current = binding;
        return () => {
          if (current === binding) current = undefined;
          for (let i = 0; i < links.length; i++) links[i]?.dispose();
        };
      },
    };
    return binding;
  }

  return function track<P, T>(render: (props: P) => T, props: P) {
    const reads: unknown[] = [];
    const outer = active;
    const start = revision;
    active = { derived: false, reads };
    let value: T;
    try {
      value = render(props);
    } finally {
      active = outer;
    }
    // A discarded render cannot replace the mounted subscription. React
    // switches bindings only on commit, and rechecks for intervening writes.
    const binding =
      current && sameReads(current.deps, reads) ? current : bind(reads);
    let checked = start;
    let version = start;
    function getSnapshot() {
      if (checked !== revision) {
        if (inputsChanged(reads)) version = revision;
        checked = revision;
      }
      return version;
    }
    return { value, subscribe: binding.subscribe, getSnapshot };
  };
}

// A detached row reads from storage, so stale handles never pin a removed
// payload or a slot. Only live nodes are owned by the index. Two independently
// prepared readers can connect to the same key before either sees the other.
class KeyNode<K, T> implements Node {
  private listeners: Node['subs'] = null;
  subsTail: Node['subsTail'] = null;
  nextQueued: Node | null = null;
  prev: KeyNode<K, T> | undefined;
  next: KeyNode<K, T> | undefined;
  constructor(
    readonly key: K,
    private read: (key: K) => T,
    private live: Map<K, KeyNode<K, T>>,
    private input: (key: K, tracking?: boolean) => unknown,
    private write?: (key: K, value: T) => boolean
  ) {}
  get value() {
    return this.input(this.key);
  }
  get subs() {
    return this.listeners;
  }
  set subs(value: Node['subs']) {
    if (value && !this.listeners) {
      this.next = this.live.get(this.key);
      if (this.next) this.next.prev = this;
      this.live.set(this.key, this);
    } else if (!value && this.listeners) {
      if (this.prev) this.prev.next = this.next;
      else if (this.next) this.live.set(this.key, this.next);
      else this.live.delete(this.key);
      if (this.next) this.next.prev = this.prev;
      this.next = this.prev = undefined;
    }
    this.listeners = value;
  }
  get() {
    const value = this.peek();
    if (active)
      collect(
        active,
        this,
        this.input === this.read ? value : this.input(this.key, true)
      );
    return value;
  }
  peek() {
    return this.read(this.key);
  }
  set(value: T) {
    if (!this.write) throw Error('Read-only collection source');
    return this.write(this.key, value);
  }
  subscribe = subscribe;
}

// Internal adapter for keyed storage. Publish inside a batch so every live
// handle is queued before any listener can remove or replace a row.
export function keyedSources<K, T>(
  read: (key: K) => T,
  input: (key: K, tracking?: boolean) => unknown = read,
  write?: (key: K, value: T) => boolean
) {
  const live = new Map<K, KeyNode<K, T>>();
  function at(key: K): Source<T> {
    return (live.get(key) ??
      new KeyNode(key, read, live, input, write)) as unknown as Source<T>;
  }
  return {
    at,
    has(key: K) {
      return live.has(key);
    },
    get(key: K) {
      return active ? at(key).get() : read(key);
    },
    publish(key: K) {
      revision++;
      for (let node = live.get(key); node; node = node.next) enqueue(node);
    },
  };
}
