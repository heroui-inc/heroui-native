# `@heroui-native/react-store`

React bindings for [signals](../signals/README.md). The core decides
which values changed. React decides which components render and commit.
The adapter connects the two through `useSyncExternalStore`.

## Choose a React boundary

| Approach                     | Best fit                                                       | What triggers a store-driven update                                   |
| ---------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| `externalStore(source)`      | A stable signal or shared computed                             | The source publishes a different snapshot                             |
| `useTracked(select, equal?)` | A selection that depends on props, branches or several signals | The selected result changes                                           |
| `observer(Component)`        | A component that reads signals directly throughout its render  | A tracked input changes, even if the resulting JSX would be identical |
| `useScopeEffect(setup)`      | Logging, synchronization or other imperative work              | Listeners run without requesting a React render themselves            |

These boundaries only control **store-driven** updates. Props, local state
and React context can still cause renders.

## 1. Adapt a stable source

When several components need the same derived value, define it once and
share the computed. The adapter binds the core methods and turns the
disposable subscription into the cleanup function React expects.

```tsx
import { computed, signal } from '@heroui-native/signals';
import { externalStore } from '@heroui-native/react-store';
import { useSyncExternalStore } from 'react';
import { Text } from 'react-native';

const unread = signal(0);
const badge = externalStore(
  computed(() => (unread.get() > 99 ? '99+' : String(unread.get())))
);

function Badge() {
  const text = useSyncExternalStore(badge.subscribe, badge.get, badge.get);
  return <Text>{text}</Text>;
}
```

Changing `unread` from 100 to 101 leaves the snapshot at `'99+'`. The
computed filters that update before it reaches `Badge`. Creating the adapter
inside every render would give React a new `subscribe` function each time.
Use module scope for intentionally shared state. For local state, create the
store once per owner with a lazy `useState` initializer.

## 2. Track a selector

```tsx
import { keyedMembership } from '@heroui-native/signals';
import { useTracked } from '@heroui-native/react-store';
import { Text } from 'react-native';

const selection = keyedMembership<readonly string[]>([]);

function Row({ id }: { id: string }) {
  const selected = useTracked(() => selection.members.get(id));
  return <Text>{selected ? 'Selected' : 'Available'}</Text>;
}
```

The row reads one membership signal. If a recycled row changes from `id="a"`
to `id="b"`, its subscription must move even if both IDs are unselected.
`useTracked` commits the new reads independently of whether the result
compares equal.

A selector can capture props. By default, `useTracked` compares results
with `Object.is`. Pass a custom equality function if your selector returns
a new object that can represent the same value.

## 3. Track the render itself

```tsx
import { signal } from '@heroui-native/signals';
import { observer } from '@heroui-native/react-store';
import { Text } from 'react-native';

const online = signal(false);
const name = signal('Guest');

const Status = observer(function Status() {
  return <Text>{online.get() ? name.get() : 'Offline'}</Text>;
});
```

While offline, `Status` doesn't read `name`, so changing the name won't
invalidate it. `observer` wraps the component in `memo` and uses one
`useSyncExternalStore` hook for its render. It still subscribes to each
distinct source it reads. Repeated reads of one source share a subscription.

Read signals synchronously on every render that needs them. A read hidden
inside a skipped `useMemo` callback won't be recorded on that render.
Reads in event handlers, effects and separately rendered children are not
dependencies of the parent render. Use `peek()` for intentional snapshots.

## Bridge React props into a stable store

Use `usePropStore` when React owns the inputs but descendants need narrow
signal subscriptions. Pass the stable store through context
so descendants can read the properties they need.

```tsx
import { batch, computed, signal } from '@heroui-native/signals';
import { usePropStore } from '@heroui-native/react-store';

type Inputs = { disabled: boolean; saving: boolean };

function useButtonStore(inputs: Inputs) {
  return usePropStore(
    inputs,
    (initial) => {
      const props = {
        disabled: signal(initial.disabled),
        saving: signal(initial.saving),
      };
      const blocked = computed(
        () => props.disabled.get() || props.saving.get()
      );
      return { props, store: { blocked } };
    },
    batch
  );
}
```

The factory runs when the binding is initialized. It captures the initial
keys and optional fourth argument, a map of per-prop equality functions.
Keep the input shape fixed: include optional keys with `undefined` from
the start. Later props publish together in a layout effect, **not during
render**. A render can therefore read the previous committed values.
Use the React props directly if the current render needs the new inputs.

## Own imperative subscriptions

```tsx
import { signal } from '@heroui-native/signals';
import { useScopeEffect } from '@heroui-native/react-store';
import { useCallback } from 'react';

const progress = signal(0);

function useProgressLog(jobId: string) {
  useScopeEffect(
    useCallback(
      (listen) => {
        listen(progress, (value) => console.log(jobId, value));
      },
      [jobId]
    )
  );
}
```

`useScopeEffect` creates a scope in a passive effect. React disposes it
on unmount or when `setup` changes identity. Keep setup synchronous and
stable. Only subscriptions added through `listen` belong to the scope.
A screen that loses focus can remain mounted. See [ownership and cleanup](../signals/README.md#choose-a-subscription-by-lifetime).
