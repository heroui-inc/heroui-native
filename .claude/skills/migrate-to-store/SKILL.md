---
name: migrate-to-store
description: Migrate HeroUI Native components to @heroui-native/store-core and @heroui-native/store-react. Use for store refactors, controlled/uncontrolled selection, per-item render isolation, or public ref subscriptions like Tabs and Accordion.
---

# Migrate a component to the package store

## Source of truth

Read [store-core](../../../packages/store-core/README.md) and
[store-react](../../../packages/store-react/README.md) first. Use the public
package names in source, never relative paths into `packages` or the legacy
`src/helpers/internal/store`. Keep the implementations in `packages/`.
Do not move, copy or fork the engines into `src`, or add them to public
HeroUI exports. Install from the repository root with Yarn.

- `@heroui-native/store-core`: `signal`, `computed`, `batch`, `keyedMembership`,
  scopes, subscription groups, `Source<T>`, `Cell<T>`, `Subscription`.
- `@heroui-native/store-react`: `useTracked`, `usePropStore`, `useScopeEffect`,
  `externalStore`, `observer`.
- `@heroui-native/store-core/testing`: `countSubscribers` in tests only.
- `src/helpers/internal/store-v2.ts`: HeroUI control and public subscription
  conventions (`useControllableStore`, `subscribeValue`, `useSubscription`).
  This is component policy, not a second store implementation.

Reference implementations:

| File                                          | Pattern                                                       |
| --------------------------------------------- | ------------------------------------------------------------- |
| `src/primitives/tabs/tabs.tsx`                | Single selection, `usePropStore`, trigger and panel selectors |
| `src/primitives/accordion/accordion.tsx`      | Single/multiple selection, normalized public values           |
| `src/primitives/accordion/accordion.utils.ts` | Pure next-value logic and normalization                       |
| `src/components/tabs/tabs.context.ts`         | Per-key layout cells, dynamic dependencies and cleanup        |
| `src/components/accordion/accordion.hooks.ts` | Public hooks that hide store internals                        |
| `src/components/accordion/accordion.list.tsx` | Memoized data-driven rows                                     |

## 1. Fit and API

Prioritize collections where a shared value currently wakes all rows. For
a standalone boolean, explain the limited benefit before migrating. Agree on
the public API before changing it; do not silently change selection rules,
mounting, accessibility or ref behavior. Record a baseline first if measuring.

## 2. Root and accepted state

Create one stable store per root. Pass that store through context; never
publish a new context object for a selection change. For string keys,
including multiple selection, use the package membership index:

```tsx
import { batch, keyedMembership, signal } from '@heroui-native/store-core';
import { usePropStore, useTracked } from '@heroui-native/store-react';
import { useControllableStore } from '../../helpers/internal/store-v2';

type Value = string | undefined;
const { store: selection, setValue } = useControllableStore(
  { prop: value, defaultProp: defaultValue, onChange: onValueChange },
  keyedMembership<Value>
);
const store = usePropStore(
  { config },
  (initial) => {
    const props = { config: signal(initial.config) };
    return {
      props,
      store: {
        value: selection.source,
        selected: selection.members,
        config: props.config,
        setValue,
      },
    };
  },
  batch
);
```

- Memoize `config` including styled `extra`. Keep `usePropStore` input
  keys fixed. Its factory runs once per store: don't capture changing props
  there. Synchronize settings at commit, never write cells in render.
- `undefined` means uncontrolled. `defaultValue` initializes once. Controlled
  requests call the handler; only the accepted prop is published. Switching
  to uncontrolled clears the value. Use the shared helper for same-tick
  composition, rejected requests and latest callbacks.
- Build updates from `setValue(latest => getNextValue(latest, ...))`.
  Preserve identity for no-ops. Do not mutate arrays, write directly to
  membership cells or maintain your own changed-key diff. `''` is valid.
- `get()` tracks a dependency; `peek()` reads without tracking. Methods
  need their receiver: use `next => cell.set(next)`, never pass `cell.set`
  unbound. A function passed to `set` is an updater.

## 3. Items, parts and reactions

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
spread-copy it. Expose `getValue: () => store.value.peek()` and
`subscribe: options => subscribeValue(store.value, options)`. Normalize
both next and previous public values where necessary (empty multiple: `[]`).
Public callbacks receive `(next, previous)` only for accepted changes;
support abort and idempotent unsubscribe. Use `useSubscription` for the
public hook with `[ref, options.signal]` dependencies and the latest callback.

Preserve discriminated modes, generic inference and ref types. No public
`any`. Keep deprecated aliases where required. For a data API, memoize
rows, read inline `renderItem` through a ref and document `extraData`.
Keep public exports in the component barrel.

## 5. Motion and verification

Follow `docs/v2/animations.md` and existing `src/helpers/internal/motion`
patterns. Before changing animation behavior, consult React Native animation
guidance. Use `data-*` classes for state, motion transitions for timing,
and respect `false`, `'disable-all'` and provider reduced motion. Do not
start an effect-driven animation for every selection or read shared values
during render. Keep scroll and gesture work on the UI thread.

Follow [the test matrix](references/testing.md). Test controlled rejection,
same-tick updates, no-ops, StrictMode, changed-key commits, recycled rows,
subscription cleanup, native ref methods, accessibility and RTL. Test the
production selector rather than a parallel test-only subscription.

Run targeted tests first, then `yarn test --runInBand --roots src packages`,
`yarn typecheck`, `yarn typecheck:stores`, `yarn lint` and `yarn prepare`.
If changing package code, also run `yarn test:store-core` and
`yarn test:store-react`. Verify the built library resolves the store without
requiring consumers to install private Yarn portals.

Update component docs, migration notes and examples. Check the requested
devices, including RTL, accessibility and rotation where relevant. Do not
modify device settings or install a different build without authorization.
For performance claims use [Release measurements](references/measuring.md)
on the same device and workload with Compiler on and off. Do not attribute
legacy benchmarks to the package implementation.
