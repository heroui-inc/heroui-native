---
name: migrate-to-store
description: Migrate HeroUI Native components to @heroui-native/signals and @heroui-native/react-store. Use for store refactors, controlled/uncontrolled selection, per-item render isolation, or public ref subscriptions like Tabs and Accordion.
---

# Migrate a component to the package store

## Source of truth

Read [signals](../../../packages/signals/README.md) and
[react-store](../../../packages/react-store/README.md) first. Use the public
package names in source, never relative paths into `packages` or the legacy
`packages/react-native/src/helpers/internal/store`. Keep the implementations in `packages/`.
Do not move, copy or fork the engines into `src`, or add them to public
HeroUI exports. Install from the repository root with Yarn.

- `@heroui-native/signals`: `signal`, `computed`, `batch`, `keyedMembership`,
  scopes, subscription groups, `Source<T>`, `Cell<T>`, `Subscription`.
- `@heroui-native/react-store`: `useTracked`, `usePropStore`, `useScopeEffect`,
  `externalStore`, `observer`.
- `@heroui-native/signals/testing`: `countSubscribers` in tests only.

Reference implementations:

| File                                          | Pattern                                                       |
| --------------------------------------------- | ------------------------------------------------------------- |
| `packages/react-native/src/primitives/tabs/tabs.hooks.ts`           | Single selection, `usePropStore`, trigger and panel selectors |
| `packages/react-native/src/primitives/accordion/accordion.hooks.ts` | Single/multiple selection, normalized public values           |
| `packages/react-native/src/primitives/accordion/accordion.utils.ts` | Pure next-value logic and normalization                       |
| `packages/react-native/src/components/tabs/tabs.context.ts`         | Per-key layout cells, dynamic dependencies and cleanup        |
| `packages/react-native/src/components/accordion/accordion.hooks.ts` | Public hooks that hide store internals                        |
| `packages/react-native/src/components/accordion/accordion.list.tsx` | Memoized data-driven rows                                     |

## 1. Fit and API

Prioritize collections where a shared value currently wakes all rows. For
a standalone boolean, explain the limited benefit before migrating. Agree on
the public API before changing it; do not silently change selection rules,
mounting, accessibility or ref behavior. Record a baseline first if measuring.

## 2. Root and accepted state

Use `usePropStore(inputs, create, batch)` directly in the primitive root.
Return `{ props, store }` from the factory and share only the stable `store`
through context. Keep component-specific behavior in the component; don't
add wrapper hooks or modify the store packages to implement a migration.

Create `keyedMembership(initial.value ?? defaultValue)` inside the factory.
Expose `selection.source` for broad reads and `selection.members` for items.
Bridge the controlled prop separately from the accepted selection: a parent
render with an unchanged `undefined` prop must not erase uncontrolled edits.

- Pass individual settings and styled `extra` to `usePropStore` with fixed
  input keys. Derive shared config with `computed` from those cells. Its
  factory runs once per store: don't capture changing props there.
  Synchronize settings at commit, never write cells in render.
- `undefined` means uncontrolled. `defaultValue` initializes once. Controlled
  requests call the handler; only the accepted prop is published. Switching
  to uncontrolled clears the value. `usePropStore` synchronizes props but
  cannot detect a rejected request when no prop changes. Compose synchronous
  requests in the store closure and reset to the prop at the next microtask
  or when a new prop arrives. Never force a root render to reset a request.
  Read the latest callback from its prop cell with `peek()`; don't subscribe
  items to callback identity.
- Put selection rules in store actions such as `toggle(key)`, not in the
  trigger. Build updates from `setValue(latest => getNextValue(latest, ...))`.
  Preserve identity for no-ops. Do not mutate arrays, write directly to
  membership cells or maintain your own changed-key diff. `''` is valid.
- `get()` tracks a dependency; `peek()` reads without tracking. Methods
  need their receiver: use `next => cell.set(next)`, never pass `cell.set`
  unbound. A function passed to `set` is an updater.

## 3. Items, parts and reactions

Use consistent local names in `<name>.hooks.ts`:

- `useRoot` initializes the root. `StoreContext` provides the stable store.
- `useStore` reads that store without subscribing. `useRootState` subscribes
  to the public root snapshot. Keep these separate.
- `useItemState` selects a keyed snapshot. `ItemContext` shares it with parts
  through `useItemContext`. For trigger-based parts use `useTriggerState`,
  `TriggerContext` and `useTriggerContext`.

Export views from `<name>.tsx` and hooks directly from `<name>.hooks.ts`.
List only the views, hooks and types needed by the styled layer in the
primitive `index.ts`. Keep providers and initialization hooks out of the
barrel. Check the public component barrel and package entry points for
accidental exports; preserve existing public names and types.

Read `useTracked(() => store.selected.get(key))` for a boolean. A row
needing both selection and settings should read them in one selector.
For a fresh object, use a stable selector or a comparator covering every
observable field. Read the current key inside the selector so a recycled
row retargets even when both keys have the same result.

Expose `useItemState` and an `ItemView` consuming that state. Subscribe once
in the styled item, then share the result via item context. Parts read item
context, not the broad public root hook. Keep setters on the stable store.
Return plain public values from hooks, without cells or internal config.

Use `computed(() => ...)` for shared derivations. Use `batch` for related
writes. For independent keyed data such as frames, lazily allocate a cell
per key. For imperative reactions (e.g. scrolling), use `useScopeEffect` or
an effect that calls `source.subscribe(listener)` and cleans up with
`() => subscription.dispose()`. Core subscriptions do not emit initially.
Use `externalStore` for stable sources with `useSyncExternalStore`.

## 4. Public ref, types and styled API

React 19 takes `ref` as a prop. Declare it once, omitting inherited `ref`
where needed. Keep the native node: `Object.assign(node, methods)`, never
spread-copy it. Expose `getValue: () => store.value.peek()` and implement
`subscribe` with `store.value.subscribe` and `subscription.dispose()`. Normalize
both next and previous public values where necessary (empty multiple: `[]`).
Public callbacks receive `(next, previous)` only for accepted changes;
support abort and idempotent unsubscribe. In the public hook, return the
ref unsubscribe from `useEffect` with `[ref, signal]` dependencies and keep
the latest callback in a ref updated in a layout effect.

Preserve discriminated modes, generic inference and ref types. No public
`any`. Keep deprecated aliases where required. For a data API, memoize
rows, read inline `renderItem` through a ref and document `extraData`.
Keep public exports in the component barrel.

## 5. Motion and verification

Follow `docs/v2/animations.md` and existing `packages/react-native/src/helpers/internal/motion`
patterns. Before changing animation behavior, consult React Native animation
guidance. Use `data-*` classes for state, motion transitions for timing,
and respect `false`, `'disable-all'` and provider reduced motion. Do not
start an effect-driven animation for every selection or read shared values
during render. Keep scroll and gesture work on the UI thread.

Follow [the test matrix](references/testing.md). Test controlled rejection,
same-tick updates, no-ops, StrictMode, changed-key commits, recycled rows,
subscription cleanup, native ref methods, accessibility and RTL. Test the
production selector rather than a parallel test-only subscription.

For each migrated layer that defines hooks (primitive, styled, or both),
add or update its own `__tests__/<name>.hooks.test.tsx`. Run each
[hook suite](references/testing.md#hook-tests) explicitly before the full
suite. Component integration tests alone do not satisfy this requirement.

For each styled component, audit its style branches and add or update
`packages/react-native/src/components/<name>/__tests__/<name>.styles.test.ts`. Run the
[style suite](references/testing.md#component-style-tests) with the hook
suites and report any gaps that need rendering or device checks.

Run targeted tests first, then `bun run test --runInBand`,
`bun run typecheck`, `bun run typecheck:stores`, `bun run lint` and `bun run build`.
If changing package code, also run `bun run test:signals` and
`bun run test:react-store`. Verify the built library resolves the store without
requiring consumers to install the private workspace packages.

Update component docs, migration notes and examples.
For performance claims use [Release measurements](references/measuring.md)
on the same device and workload with Compiler on and off. Do not attribute
legacy benchmarks to the package implementation.

## 6. Required device checks with Argent

Run [the Argent device matrix](references/testing.md#argent-device-matrix)
after the last behavior change. Exercise **every example variant** in both
LTR and RTL, in portrait and landscape. Verify state across live rotation.
Report interaction and layout results separately. A portrait lock, missing
device or unavailable tool is a coverage gap, not a pass. Ask before using
an unrequested physical device, changing system settings or replacing a build.
