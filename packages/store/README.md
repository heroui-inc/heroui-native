# `@heroui-native/store`

Use `createStore` to group related state and the operations that change it. Each
plain initial value becomes a writable signal. An existing signal keeps its
identity and any methods you added to it.

```ts
import { createStore } from '@heroui-native/store';

const cart = createStore({ price: 15, quantity: 1 })
  .computed(({ price, quantity }) => ({
    total: () => price.get() * quantity.get(),
  }))
  .methods(({ quantity }) => ({
    addItem: () => quantity.set((count) => count + 1),
  }));

cart.addItem();
cart.total.get(); // 30
```

Each step can read the fields and members defined before it. Computed values
are read-only. Member names must be unique.

## Extensions

`.use(extension, ...args)` passes the store and any arguments to a function.
Return an object to add members, or return nothing to configure the store.

```ts
import type { Signal } from '@heroui-native/signals';

function withMinimum({ quantity }: { quantity: Signal<number> }, min: number) {
  return {
    removeItem: () => quantity.set((count) => Math.max(min, count - 1)),
  };
}

const basket = cart.use(withMinimum, 1);
basket.removeItem();
basket.quantity.get(); // 1
```

A signal can also have its own extension. `toggle` adds a method to a boolean
signal. `resettable` adds a method that restores the value at setup.

```ts
import { signal } from '@heroui-native/signals';
import { resettable, toggle } from '@heroui-native/store';

const open = signal(false).use(toggle).use(resettable);
open.toggle();
open.reset();
```

## Delayed values

Use `debounce` to read a value after edits have paused. Keep the original
signal for input and call the function returned by `start()` when the owner
is done. The last owner to stop cancels pending delivery.

```ts
import { debounce } from '@heroui-native/store';

const search = createStore({ text: '' }).computed(({ text }) => ({
  query: text.use(debounce, 300),
}));

const stop = search.query.start();
const subscription = search.query.subscribe((query) => console.log(query));
search.text.set('notebooks');

// When the owner is disposed
subscription.dispose();
stop();
```
