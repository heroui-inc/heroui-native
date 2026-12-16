# `@heroui-native/signals`

Use signals to read and update values, derive values from other signals and
subscribe to changes. For component bindings, see [React Store](../react-store/README.md).

## Reading and writing values

`signal` creates a writable signal. A `computed` value is read-only and tracks
the signals it reads while its selector runs.

```ts
import { batch, computed, signal } from '@heroui-native/signals';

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

| Read                 | When to use it                                                           |
| -------------------- | ------------------------------------------------------------------------ |
| `source.get()`       | Read the current value and, if a tracker is active, record a dependency. |
| `source.peek()`      | Read the current value without making the caller depend on this source.  |
| `untracked(() => …)` | Suppress tracking for a block of reads, for example diagnostic logging.  |

Tracking is synchronous. Reads after `await` or inside a later timer don't
belong to the original selector. Keep selectors pure. A computation that
reads itself, directly or indirectly, throws a dependency-cycle error.

## Updating related values

`batch(fn)` delays notifications until the outermost synchronous batch exits.
Writes are immediately readable. If a write inside a batch throws, earlier
changes remain in place.

Signals compare values with `Object.is`. For object values, pass a new object
when the data changes. A computed signal can take an optional equality
function as its second argument.

Call methods on their signal, for example `count.get()`. Use
`count.set(n => n + 1)` to update from the previous value. To store a
function itself, wrap it in an updater such as `callback.set(() => next)`.

## Choose a subscription by lifetime

| API                               | Best fit                                             | What the owner can dispose     |
| --------------------------------- | ---------------------------------------------------- | ------------------------------ |
| `source.subscribe(fn)`            | One independent listener                             | That listener                  |
| `source.subscribe(fn, context)`   | Pass a context value to a shared handler             | Each listener independently    |
| `subscriptionGroup(source, fn)`   | One source and handler, many contexts                | The entire group               |
| `createScope()`                   | Several sources and handlers owned by one feature    | All registrations in the scope |
| `createIndexedScope(sources, fn)` | A stable array where the position is the callback ID | All registered positions       |

```ts
import { createScope, signal } from '@heroui-native/signals';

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

## Track membership

Use `keyedMembership` to follow whether a particular ID is selected.

```ts
import { keyedMembership } from '@heroui-native/signals';

const selected = keyedMembership<readonly string[]>(['a']);
const row = selected.members.at('b').subscribe((active) => console.log(active));
selected.set(['a', 'b']); // true
selected.set(['b']); // No change for b
row.dispose();
```

Write through `selected.set` to update the selection and its membership signals together.

## Ordered collections

Use `collection` for plain records with stable string or number keys. The key defaults to the type parameter `'id'`. For another field, specify it as the second type parameter, for example `collection<Product, 'sku'>({ key: 'sku' })` when Product has a string SKU.

```ts
import { collection, computed } from '@heroui-native/signals';

type Product = { id: string; price: number; quantity: number };
const products = collection<Product>({ key: 'id' });
const price = products.field('a', 'price');
const subscription = products
  .at('a')
  .subscribe((row) => console.log(row?.price));

products.add({ id: 'a', price: 10, quantity: 2 });
products.add({ id: 'b', price: 20, quantity: 1 });
products.set('a', 'price', 12);
price.set(13);
products.move('a', 'b'); // Place a immediately after b.
products.move('a', null); // Move a to the front.
products.remove('a'); // The subscriber receives undefined.
subscription.dispose();
```

- `get(id)` tracks a row. `peek(id)` reads it without tracking. `at(id)` follows the ID through removal and reinsertion.
- `size.get()` tracks the count. `ids()` tracks membership and order. Use `toArray()` for the ordered records. Avoid changing the collection during `forEach`.
- `field(id, name)` follows one property and reads as `undefined` while the row is missing.
- `set(id, name, value)` and `field(id, name).set(value)` edit the stored object in place. Existing references see the edit. Assigning directly to a property bypasses notifications.
- `update(id, patch)` creates a new row with a shallow merge. `replace(row)` supplies a complete replacement. Use these when you need to preserve the previous row.
- Keys must be unique. Changing a row’s key throws. Use `batch` to group related edits.

### Choosing how to edit

```ts
const item = { id: 'a', price: 10, quantity: 2 };
products.add(item);
const quantity = products.field('a', 'quantity');
const total = computed(() => (price.get() ?? 0) * (quantity.get() ?? 0));

price.set(25);
item.price; // 25, the same object
total.get(); // 50
products.update('a', { price: 30 });
item.price; // 25, a new row was published
products.remove('a');
total.get(); // 0, a removed item contributes nothing
```

When a selector depends on a property of a mutable row, return that property
from the selector. Returning the same row reference can hide changes from an
identity comparison.
