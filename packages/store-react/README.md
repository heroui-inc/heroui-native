# `@heroui-native/store-react`

React bindings for [store-core](../store-core/README.md). The core decides
which values changed. React decides which components render and commit.
The adapter connects the two through `useSyncExternalStore`.

## Choose a React boundary

| Approach                     | Best fit                                                       | What triggers a store-driven update                                   |
| ---------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| `externalStore(source)`      | A stable cell or shared computed                               | The source publishes a different snapshot                             |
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
import { computed, signal } from '@heroui-native/store-core';
import { externalStore } from '@heroui-native/store-react';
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
Use module scope only for intentionally shared state; otherwise create the
store once per owner, for example with a lazy `useState` initializer.

## 2. Track a selector

```tsx
import { keyedMembership } from '@heroui-native/store-core';
import { useTracked } from '@heroui-native/store-react';
import { Text } from 'react-native';

const selection = keyedMembership<readonly string[]>([]);

function Row({ id }: { id: string }) {
  const selected = useTracked(() => selection.members.get(id));
  return <Text>{selected ? 'Selected' : 'Available'}</Text>;
}
```

The row reads one membership cell. If a recycled row changes from `id="a"`
to `id="b"`, its subscription must move even if both IDs are unselected.
`useTracked` commits the new reads independently of whether the result
compares equal.

Each `useTracked` call uses one React external-store hook and one live
computed. An inline selector can capture current props without `useCallback`.
A changed selector identity still requires a draft snapshot. Prefer a
primitive result when possible. Returning a fresh object can cause updates
under the default `Object.is` comparison; pass a comparator only if it
accounts for every observable field.

## 3. Track the render itself

```tsx
import { signal } from '@heroui-native/store-core';
import { observer } from '@heroui-native/store-react';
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

### How narrow is the update?

A plain `<Text>{name.get()}</Text>` does **not** subscribe by itself.
Inside an observer, the subscription belongs to the component, not to the
JSX expression. If an expensive sibling must stay out of that update,
put the subscription in a leaf:

```tsx
function Profile() {
  return (
    <>
      <Status />
      <SlowComponent />
    </>
  );
}
```

A signal update observed only by `Status` doesn't ask `Profile` to render.
This uses ordinary React reconciliation. It doesn't patch native views,
skip Fabric, or synchronize values with a Reanimated worklet runtime.

## How tracking survives interrupted renders

| Phase   | `useTracked`                                                                            | `observer`                                                                                                |
| ------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Render  | Prepare a selector snapshot and record its inputs.                                      | Run the component and record its synchronous reads.                                                       |
| Commit  | Recheck the snapshot and reconcile the live computed's dependencies in a layout effect. | React subscribes to the committed binding. The binding can be reused when the read sequence is unchanged. |
| Write   | Compare the selected value before notifying React.                                      | Invalidate the render snapshot. The component body never runs inside graph delivery or `getSnapshot`.     |
| Unmount | Remove the subscription to the computed.                                                | Dispose the binding's source subscriptions.                                                               |

A discarded render must not replace the mounted component's subscriptions.
Both approaches use the core's [tracking primitives](../store-core/src/tracking.ts)
to separate speculative reads from live links. React can recheck a snapshot
if a write lands between render and subscription.

## Bridge React props into a stable store

Use `usePropStore` when React owns the inputs but descendants need narrow
signal subscriptions. Pass the stable store through context rather than
recreating a context value on every prop change.

```tsx
import { batch, computed, signal } from '@heroui-native/store-core';
import { usePropStore } from '@heroui-native/store-react';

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
import { signal } from '@heroui-native/store-core';
import { useScopeEffect } from '@heroui-native/store-react';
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
stable. Only subscriptions added through `listen` belong to the scope;
there is no ambient ownership. Cleanup revokes callbacks immediately and
may unlink large graphs over multiple turns. Navigation blur alone is not
an unmount. See [ownership and cleanup](../store-core/README.md#choose-a-subscription-by-lifetime).

## Development

Run `npm run test:store-react` from the repository root. Tests cover
conditional subscriptions, interrupted snapshots, props, Strict Mode and
cleanup. See [local setup](../README.md) for package linking and typechecks.
