# Internal signals: store engine for components

`signal.ts` (engine) and `use-signal.ts` (React bindings), in `src/helpers/internal/store/`, are the
state layer under HeroUI Native components. It is **internal**:
apps never see signals. Components expose props (`value` / `onValueChange`),
ref methods (`getValue`, `subscribe({ callback, signal? })`) and
`useXxxSubscription` hooks built on it.

## Goal

Compound components (Root, Item, parts) share state across many consumers.
React context re-renders **every consumer** on every change, and React
Compiler cannot fix that (measured below). The goal:

- only the components whose value changed re-render, however many parts or
  items there are;
- O(1) updates for "one of N" state (selection, focus, keyed values);
- derived state that recomputes lazily and wakes nobody when its result is
  unchanged;
- the fastest option on **Hermes** on a low-end Android phone, not on V8;
- controlled and uncontrolled modes, with or without React Compiler.

## API

```ts
// store/signal.ts
signal(value)                            // get / set(value | updater) / subscribe
computed([a, b, …], (a, b, …) => value)  // lazy, explicit sources, Object.is cut-off
effect([a, b], (a, b) => cleanup?)       // runs now + once per round; returns dispose
batch(() => { … })                       // one notification round for all writes

keyedSignal((key) => initial)            // a signal per key, created lazily: .at(key)
keyedSelector(source, getKey)            // "is key selected": a change marks 2 keys
keyedComputed(source, select, changed)   // a value per key: only `changed` keys recompute

subscribeSelection(source, select, (next, previous) => …)  // change-only callback
bindAbortSignal(unsubscribe, abortSignal?)                 // AbortController support

// store/use-signal.ts
useSignal(source, selector?, isEqual?)   // re-render when the selected value changes
useSignals([a, b], select?)              // several sources, one subscription
useKeyedSignal / useKeyedSelection / useKeyedComputed
useSignalEffect(source, selector, fn)    // react to changes without re-rendering
useControllableSignal({ prop, defaultProp, onChange, optimistic })
useSubscription(subscribe, callback, deps)  // hook form of a ref's subscribe
```

Dependencies are **declared**, not tracked: `computed([price, qty], fn)`
instead of `computed(() => price() * qty())`. Tracking re-runs dependency
discovery on every execution, which costs real time on Hermes (no JIT); the
array makes the inputs visible in the call.

### Patterns

- **Compound component:** keep the signals in context (the context value
  never changes), use `useControllableSignal` in the Root, subscribe **once
  per item** (`useKeyedSelection`) and pass the value down to the parts.
  Wrap items in `memo`.
- **Public subscriptions:** a component's ref `subscribe` uses
  `subscribeSelection` (fires on changes only) plus `bindAbortSignal`; its
  hook form uses `useSubscription`. Both auto-clean up in `useEffect`:
  `useEffect(() => ref.current?.subscribe({ callback }), [])`.
- **Internal side effects** (scroll a native list to the value): `effect` /
  `useSignalEffect`.

## Design

```
Node:  signal | keyed entry | computed | bridge (foreign store)   one int of bit flags
Edge:  Link: one object in TWO lists (dep.subs ⇄, sub.deps →)       7 fields

Write  → walk the node's subscriber list once
           plain listener   → called directly
           computed         → marked DIRTY, queued ONCE (not its subscribers)
           useSignals row   → queued ONCE
Drain  → queued computeds first: recompute lazily; same value → stop, O(1)
           then rows: each runs once per round, after every computed settled
Batch, or a write inside a listener → node queued once, never walked nested
Keys   → dense array for integer keys < 16384, Map otherwise (strings, Julian days)
```

- Push-pull like alien-signals / Vue 3.6 / Preact signals / Reactively:
  writes only mark, values are pulled on read. A computed reads its inputs
  first (refreshing them), so dependencies settle before dependents: no
  topological sort, no double computation, no glitches in diamonds.
- No global registry: nodes are plain objects. A component's graph is
  garbage-collected with it; only the scheduler (a few module variables) is
  shared, which makes `batch` and cross-component computeds work.
- No recursion while walking, no Array/Set/Map in the notification core
  (queues and lists are intrusive). Reading a computed pulls its inputs
  recursively: chains of 1000 computeds work, several thousand exceed the
  stack (component graphs are a few levels deep).
- **Errors:** a throwing listener, subscriber or computed does not stop the
  round. The walk resumes at the next link and the queues drain completely;
  the first error is rethrown to the writer (`set`, or the end of `batch`)
  once every subscriber ran, so one failing subscriber (e.g. an app's
  `ref.subscribe` callback) cannot starve the others or leave work queued
  for a later write. A computed whose function throws keeps no stale value:
  the next read recomputes, and throws again for the same inputs.

## Linked-list subscribers

Every subscription is a `Link` object in intrusive doubly linked lists (the
structure of alien-signals, Preact signals and Vue 3.6), not an entry in a
`Set` or an array.

- **One object, two lists.** A link sits in its source's subscriber list
  (`prevSub` / `nextSub`) and in its subscriber's dependency list
  (`nextDep`). A `useSignals` row with 4 sources is 4 links and no handles
  array; unsubscribing walks the row's own list.
- **O(1) unsubscribe in any order.** Unlinking rewires two neighbours. An
  array needs a search and a shift, which turns quadratic when React tears
  down sibling subscriptions in tree (FIFO) order.
- **Notify without allocation.** A walk follows `nextSub`: no iterator
  protocol, no copy of the list (Hermes has no JIT, so iterating a `Set` or
  copying an array per notification costs real time).
- **A single-listener subscription keeps its listener on the link**, so
  `subscribe` allocates the link and its unsubscribe closure only.
- **Safe during a walk.** Listeners run during the walk, so they can
  subscribe and unsubscribe mid-notification:
  - a link removed before its turn is skipped (`detach` clears `fn` / `sub`
    but keeps `nextSub`, so a walk paused on it continues);
  - a link added during the walk starts with the next change (each link
    records the walk round it was created in: `epoch`).
- **Queues are intrusive too.** Batched writes and queued subscribers are
  chained through a `nextQueued` field on the nodes themselves.

Listener storage head-to-head (same device and method as below):

| Operation                             | linked list | `Set` + `forEach` | tombstone array | copy-on-write array |
| ------------------------------------- | ----------- | ----------------- | --------------- | ------------------- |
| notify 1 listener                     | 444 ns      | 611 ns            | 497 ns          | **421 ns**          |
| notify 100 listeners                  | 29.2 µs     | 37.6 µs           | 28.0 µs         | **26.9 µs**         |
| 1000 subscribe, then unsubscribe FIFO | 581 µs      | **524 µs**        | 770 µs          | 3.33 ms             |
| add + remove with 100 existing        | **576 ns**  | 1.08 µs           | 727 ns          | 795 ns              |

The linked list is never the worst, is the best at what components do most
(one subscriber mounting and unmounting), and within ~10% of the best on
notify. Copy-on-write arrays notify fastest but go quadratic on mount churn;
a `Set` churns fastest but notifies 30% slower and costs twice as much per
add + remove.

## History

1. **First store**: `createStore` + a `Set` of listeners, read through
   `useStoreValue` selectors, replacing context in components with many
   consumers.
2. **Hermes tuning**: intrusive linked-list listeners (O(1) unsubscribe in
   any order), cells per key, keyed selector, one subscription per row for
   several sources, no destructuring / spread / `for…of` on hot paths. 2-8x
   faster than the first store.
3. **alien-signals added to the benchmark**: ours already beat it on Hermes
   in every scenario (it only wins on V8).
4. **Node handles** ("step2"): internal callers keep the list node instead of
   an unsubscribe closure. First try was not faster: on the test phone a JS
   call costs ~250 ns and an allocation ~550 ns, and the generic helper calls
   cancelled the saved allocation. Inlining fixed it.
5. **Push-pull graph** (this engine). The first version queued every
   subscriber and coloured each one PENDING: 3-12x slower on plain writes
   (set-100 38.8 µs vs 8.4 µs, batch 133 µs vs 11 µs). Rewritten to queue
   **nodes**: plain listeners run during the walk, a computed is queued once
   and cuts off in O(1). Then links lost a field (alive = `fn` or `sub` set)
   and keyed entries are walked directly.
6. **Signal names**: `signal` / `computed` / `effect` with explicit
   sources, N-input `computed` with a 1-2 input fast path, `effect` with
   cleanup, `useSubscription`, `bindAbortSignal`.

## Metrics

Device: low-end Android phone (Unisoc UMS9230E, 3.6 GB RAM), Release build, Hermes,
React Native 0.88.1 (Expo SDK 58), arm64. Median of calibrated batches;
every case verifies the exact number of notifications it delivered, so no
library wins by skipping work. Libraries used idiomatically: zustand 5.1,
jotai 3.1, Legend-State 3.0.0-next.1, MobX 7.1, alien-signals 3.2.1.

### Core (no React)

| Scenario                                           | ours        | step2 (previous) | zustand  | alien-signals |
| -------------------------------------------------- | ----------- | ---------------- | -------- | ------------- |
| create a store                                     | 694 ns¹     | 696 ns¹          | 1.97 µs  | 1.01 µs       |
| set, 1 subscriber                                  | 474 ns      | 404 ns           | 1.97 µs  | 3.0 µs        |
| set, 100 subscribers                               | 9.47 µs     | 8.39 µs          | 23.9 µs  | 151 µs        |
| selection change, 1000 rows                        | **1.33 µs** | 1.73 µs          | 215 µs   | 6.6 µs²       |
| derived value, 1 subscriber                        | 2.19 µs     | 0.84 µs          | 2.05 µs  | 5.7 µs        |
| derived value unchanged, 100 subscribers (cut-off) | **1.41 µs** | 33.4 µs          | 22.2 µs  | 105 µs        |
| diamond (a → b, c → d), 100 subscribers            | **55.3 µs** | 188 µs           | 57.3 µs  | 177 µs        |
| 10 writes in a batch, 100 subscribers              | 12.6 µs     | 10.8 µs          | 24.2 µs  | 245 µs        |
| subscribe + unsubscribe                            | 770 ns      | 747 ns           | 664 ns   | 2.4 µs        |
| mount + unmount 1000 subscribers                   | 744 µs      | 773 µs           | 597 µs   | 2.35 ms       |
| store side of mounting 1000 rows (4 sources each)  | 9.30 ms     | 10.29 ms         | 4.56 ms³ | 14.0 ms       |

¹ Same-call A/B (alternating order). The suite's `create` row shows 817 ns
for ours because that case looks the function up through a shared module
namespace; the bytecode of `signal()` is identical to step2's.
² A boolean signal per row flipped by hand; a computed per row is 2.4 ms.
³ Different design: one subscription per row. With the same shape, ours is
4.86 ms vs zustand 4.68 ms. Per-key nodes cost mount time and win every
update (below).

### 1000-row list in React (select, toggle, rename, filter)

|                          | ours (`useSignals`) | zustand | step2   |
| ------------------------ | ------------------- | ------- | ------- |
| mount                    | 30.8 ms             | 28.2 ms | 40.3 ms |
| select (2 rows change)   | **6.2 ms**          | 25.7 ms | 7.0 ms  |
| toggle one row           | **5.9 ms**          | 29.3 ms | 6.7 ms  |
| filter (889 rows change) | **46.4 ms**         | 76.3 ms | 51.5 ms |
| check all (1000 rows)    | **53.6 ms**         | 74.1 ms | 61.0 ms |

Zustand runs every row's selector on every write (20-26 ms of `notify` per
click); ours notifies in ~0.07 ms. 0 parity errors in every run.

### Compound components: 1000 items × 3 parts, change time

|                                            | Compiler off | Compiler on |
| ------------------------------------------ | ------------ | ----------- |
| context, parts read Root context (1 part)  | 25.8 ms      | 24.6 ms     |
| context, parts read Root context (3 parts) | 62.4 ms      | 63.1 ms     |
| context, Radix style, naive                | 82.8 ms      | 23.5 ms     |
| context, Radix style, `useMemo` + `memo`   | 56.8 ms      | 24.5 ms     |
| **signals in context, subscribe per item** | **7.6 ms**   | **7.8 ms**  |
| signals in context, subscribe per part     | 7.3 ms       | 8.2 ms      |
| zustand in context, selector per part      | 9.8 ms       | 9.8 ms      |

- React Compiler does **not** fix context: every consumer still re-renders
  (1000 items, 23-25 ms).
- Context cost grows with every part (1 → 3 parts: 25 → 62 ms); signals stay
  flat (6.0 → 7.3 ms): only the 2 changed items re-render.
- Mount: per item 63 ms (best), per part 107 ms (3000 subscriptions),
  context 75-89 ms. React Compiler adds 20-35% mount time to every variant.

### Controlled state (parent holds `useState`)

|                                                  | Compiler off | Compiler on | Re-rendered             |
| ------------------------------------------------ | ------------ | ----------- | ----------------------- |
| form, 2 `TextInput` + 200 rows, plain `useState` | 21.0 ms      | 6.7 ms      | everything / input only |
| form, `memo` + `useCallback`                     | 5.8 ms       | 6.4 ms      | input                   |
| form, a signal per field                         | **5.6 ms**   | **5.8 ms**  | input only (no screen)  |
| compound, context `memo` + `useMemo`             | 50.2 ms      | 25.0 ms     | 1000 items              |
| compound, signals, items not `memo`              | 70.0 ms      | **8.6 ms**  | all / 2 items           |
| compound, signals, `memo` items                  | 20.0 ms      | **9.0 ms**  | 2 items                 |

- React Compiler fixes a plain `useState` form, not context.
- Without the compiler, a controlled parent rebuilding 1000 inline items
  costs ~11 ms of prop comparison even with `memo`: still 2.5x faster than
  context.

## Runtime-specific choices

Measured on Hermes today; re-measure when the runtime changes (a JIT,
Static Hermes) and revisit:

| Choice                                            | Why                                                     | If the runtime changes     |
| ------------------------------------------------- | ------------------------------------------------------- | -------------------------- |
| Explicit sources, no tracking                     | ~250 ns per call; tracking runs per execution           | tracking may become viable |
| Inlined loops, duplicated small functions         | calls are expensive on the interpreter                  | de-duplicate               |
| Flat classes, constructor assignments             | `extends` + field initializers ≈ 1 µs vs literal 655 ns | re-measure                 |
| Dense array for integer keys < 16384              | `Map` hashing on every `at(key)`                        | retune or drop             |
| No `for…of` / spread / destructuring on hot paths | the iterator protocol allocates                         | likely free with a JIT     |
| 1-2 input `computed` fast path                    | `fn.apply` costs a native call                          | re-measure                 |

## Testing and measuring

- Unit tests: `__tests__/signal.test.ts` (engine),
  `use-signals.test.tsx`, `use-signal.test.tsx` (hooks, render counts,
  compound, controlled, subscriptions). Deliberately breaking the cut-off or
  the keyed selector fails 3 and 5 tests.
- Edge cases: `__tests__/signal.edge-cases.test.ts` (errors in listeners and
  computeds, `Object.is` corner cases, duplicate changed keys, deep chains,
  `countSubscribers`) and `__tests__/use-signal.edge-cases.test.tsx`
  (`useControllableSignal` mode switches, composed updaters, optimistic;
  hooks under StrictMode with subscription counts). The error tests fail 6 of
  13 against the engine before the error handling was added.
- Device benchmark: a standalone Expo app (SDK 58, zero extra deps beyond the
  compared libraries) builds the same bench twice, React Compiler off and on
  (`EXPO_PUBLIC_REACT_COMPILER=1`), installed side by side. Suites: core,
  react, compound, controlled, feature; results as `BENCH_JSON` log lines.
  Run it on the low-end reference phone before and after any engine or
  runtime change.
