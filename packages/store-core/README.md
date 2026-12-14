# `@heroui-native/store-core`

A synchronous signal graph for JavaScript. It has no React or React Native
dependency. Use it directly for state and subscriptions, or connect it to
components with [store-react](../store-react/README.md).

## What makes a read reactive?

`signal` creates a writable **cell**. `computed` creates a read-only **source**
whose dependencies are the sources it reads while its selector runs. You
don't declare a dependency array.

```ts
import { batch, computed, signal } from '@heroui-native/store-core';

const useSale = signal(false);
const regular = signal(20);
const sale = signal(15);
const quantity = signal(2);

const price = computed(() => (useSale.get() ? sale.get() : regular.get()));
const total = computed(() => price.get() * quantity.get());

console.log(total.get()); // 40
const sub = total.subscribe((value) => console.log(value)); // No initial call

sale.set(12); // No notification: price reads regular
batch(() => {
  useSale.set(true);
  quantity.set(3);
}); // Logs 36 once
regular.set(25); // No notification: price now reads sale
sub.dispose();
```

The live graph after the batch looks like this. Arrows point from a source
to the consumer that needs to know when it changes.

```text
useSale ──┐
          ├─► price ───┐
sale ─────┘            ├─► total ─► listener
quantity ──────────────┘
regular                 (no longer connected)
```

| Read                 | When to use it                                                           |
| -------------------- | ------------------------------------------------------------------------ |
| `source.get()`       | Read the current value and, if a tracker is active, record a dependency. |
| `source.peek()`      | Read the current value without making the caller depend on this source.  |
| `untracked(() => …)` | Suppress tracking for a block of reads, for example diagnostic logging.  |

Tracking is synchronous. Reads after `await` or inside a later timer don't
belong to the original selector. Keep selectors pure. A computation that
reads itself, directly or indirectly, throws a dependency-cycle error.

## How the graph updates

The graph combines **push** for live subscriptions with **pull** for reads.
It doesn't scan every signal on every write.

1. **Read.** A computed evaluates on demand. It records each source and
   the value it saw. When the same reads occur in the same order, a cursor
   reuses the existing edges. Conditional reads can replace or remove edges.
2. **Observe.** The first subscriber connects those edges to the upstream
   sources. Each edge belongs to both the computed's dependency list and
   its input's subscriber list. Removing the last subscriber disconnects
   upstream links that are no longer needed.
3. **Write.** A changed cell advances the graph revision. Live listeners
   receive the published value, and dependent computeds enter a queue.
   A computed publishes only if its result changed. A write from a listener
   queues another round rather than changing the value halfway through the
   current delivery.
4. **Read again.** A detached computed still caches its inputs and result.
   After a write, it can validate those inputs before rerunning its selector.
   Reads inside a batch can also pull current values before notifications
   flush. If two branches feed the same computed, validation checks upstream
   computeds before using their cached results.

`batch(fn)` delays notifications until the outermost synchronous batch exits.
Writes are immediately readable. A batch is neither a rollback transaction
nor a way to schedule work on another thread.

Cells compare with `Object.is`. Replace changed objects instead of mutating
and setting the same reference. `computed(select, equal)` can preserve the
previous result when a custom comparator says two results are equivalent.
Compare every field that consumers rely on.

Core methods need their receiver: call `count.get()` rather than passing
`count.get` as a bare callback. Use `count.set(n => n + 1)` for an update;
to store a function itself, wrap it in an updater: `callback.set(() => next)`.

## Choose a subscription by lifetime

| API                               | Best fit                                              | What the owner can dispose     |
| --------------------------------- | ----------------------------------------------------- | ------------------------------ |
| `source.subscribe(fn)`            | One independent listener                              | That listener                  |
| `source.subscribe(fn, context)`   | Reuse a handler across IDs without one closure per ID | Each listener independently    |
| `subscriptionGroup(source, fn)`   | One source and handler, many contexts                 | The entire group               |
| `createScope()`                   | Several sources and handlers owned by one feature     | All registrations in the scope |
| `createIndexedScope(sources, fn)` | A stable array where the position is the callback ID  | All registered positions       |

```ts
import { createScope, signal } from '@heroui-native/store-core';

const online = signal(false);
const unread = signal(0);
const scope = createScope();

scope.run((listen) => {
  listen(online, (value) => console.log('online', value));
  listen(unread, (value, label) => console.log(label, value), 'unread');
});

scope.dispose();
```

Ownership is **explicit**. Only `listen` and `scope.subscribe` enroll
listeners. Calling `source.subscribe` inside `run` still returns an
independent handle. If setup throws, `run` disposes the scope and rethrows.

### What changes the cost on Hermes?

- **Group:** `group.add(context)` appends a context. One link delivers to
  all contexts in order. Disposal drops the array reference and unlinks
  once. Broadcasting still visits every context.
- **Scope:** one link per distinct source points into a table of callbacks
  stored in pages. Callbacks for the same source share one position in its
  delivery order. They run together, not interleaved with other owners.
- **Indexed scope:** an empty cell can hold a shared handler and page-local
  slot in its existing subscriber fields. A second subscriber promotes the
  pair to a linked list. Busy cells and computed sources use ordinary links.
  Repeated array entries are separate subscriptions.

For indexed setup, `owner.register()` attaches all remaining positions
synchronously. Alternatively, call `owner.step()` once per host turn until
it returns `true`. Keep the array stable and cancel scheduled steps on
disposal. **Writes to positions not yet attached are not replayed.** Use
incremental setup only when partial coverage is acceptable.

Both scope types revoke callbacks immediately. They remove up to one page
of links synchronously, then schedule the rest. The current implementation
uses 1,024-slot pages, a soft 2 ms budget checked every 128 links, and a
limit of eight pages per follow-up turn. A custom scheduler must enqueue
each continuation once, asynchronously. Pending links can keep computed
dependencies active until removed. Unlinking does not force garbage collection.

## Prefer narrower updates to faster broadcasts

For a list of selected IDs, subscribe to membership rather than making
every row scan the selection:

```ts
import { keyedMembership } from '@heroui-native/store-core';

const selected = keyedMembership<readonly string[]>(['a']);
const row = selected.members.at('b').subscribe((active) => console.log(active));
selected.set(['a', 'b']); // true
selected.set(['b']); // No change for b
row.dispose();
```

Write through `selected.set` so the snapshot and key cells update together.
`members.at(key)` caches a cell for each requested key for the lifetime of
the membership store. Scope that store accordingly if keys are unbounded.

## Development

Run `npm run test:store-core` from the repository root. The Node tests
cover graph updates, ownership, promotion, cancellation and disposal.
`@heroui-native/store-core/testing` exposes `countSubscribers` for inspecting
attached links, not callback counts or retained heap. The `/tracking`
entry point is for renderer adapters. See [local setup](../README.md).
