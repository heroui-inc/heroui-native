import {
  computed,
  isSignal,
  signal,
  type ReadonlySignal,
  type Signal,
} from '@heroui-native/signals';

export function toggle(self: Signal<boolean>) {
  return { toggle: () => self.set(invert) };
}
function invert(value: boolean) {
  return !value;
}

export function resettable<T>(self: Signal<T>) {
  const initial = self.peek();
  const restore = () => initial;
  return { reset: () => self.set(restore) };
}

// Timer implementations can overflow when the delay exceeds a signed 32-bit integer.
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

// Keep the input immediate. The projection only subscribes while mounted.
export function debounce<T>(input: ReadonlySignal<T>, ms: number) {
  if (!Number.isFinite(ms) || ms < 0 || ms > MAX_TIMEOUT_MS)
    throw new RangeError(
      `Debounce delay must be between 0 and ${MAX_TIMEOUT_MS} ms`
    );
  const output = signal(input.peek());
  const view = computed(() => output.get());
  let owners = 0;
  let link: ReturnType<typeof input.subscribe> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline = 0;
  let latest = output.peek();
  const read = () => latest;
  function publish() {
    // Most edits only move a deadline. Re-arm once the current timer wakes.
    const remaining = deadline - performance.now();
    if (remaining > 0) {
      timer = setTimeout(publish, Math.ceil(remaining));
      return;
    }
    timer = undefined;
    output.set(read);
  }
  function schedule(value: T) {
    latest = value;
    deadline = performance.now() + ms;
    timer ??= setTimeout(publish, ms);
  }
  return view.use(() => ({
    start() {
      if (owners++ === 0) {
        latest = input.peek();
        link = input.subscribe(schedule);
        output.set(read);
      }
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        if (--owners) return;
        clearTimeout(timer);
        timer = undefined;
        link?.dispose();
        link = undefined;
        latest = output.peek();
      };
    },
  }));
}

type Fields<S> = {
  [K in keyof S]: S[K] extends ReadonlySignal<unknown> ? S[K] : Signal<S[K]>;
};
type Selectors = Record<string, ReadonlySignal<unknown> | (() => unknown)>;
type Results<R> = {
  [K in keyof R]: R[K] extends () => infer T ? ReadonlySignal<T> : R[K];
};
export type Store<S> = S & {
  computed<R extends Selectors>(
    factory: (state: S) => R
  ): Store<S & Results<R>>;
  methods<R extends object>(factory: (state: S) => R): Store<S & R>;
  use<P extends unknown[], R extends object | void>(
    extension: (state: S, ...args: P) => R,
    ...args: P
  ): Store<S & (R extends void ? unknown : R)>;
};

export function createStore<S extends object>(initial: S): Store<Fields<S>> {
  const store = {
    computed(factory: (state: object) => Selectors) {
      const selectors = factory(store);
      const names = Object.keys(selectors);
      for (let i = 0; i < names.length; i++) {
        const key = names[i]!;
        const source = selectors[key]!;
        add(key, isSignal(source) ? source : computed(source));
      }
      return store;
    },
    methods(factory: (state: object) => object) {
      return store.use(factory);
    },
    use(
      extension: (state: object, ...args: unknown[]) => object | void,
      ...args: unknown[]
    ) {
      const added = extension(store, ...args);
      if (added === undefined) return store;
      const names = Object.keys(added);
      for (let i = 0; i < names.length; i++) {
        const key = names[i]!;
        add(key, (added as Record<string, unknown>)[key]);
      }
      return store;
    },
  };
  function add(key: string, value: unknown) {
    if (key in store) throw Error('Duplicate store member: ' + key);
    (store as Record<string, unknown>)[key] = value;
  }
  const keys = Object.keys(initial) as (keyof S & string)[];
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]!;
    const value = initial[key];
    add(key, isSignal(value) ? value : signal(value));
  }
  return store as unknown as Store<Fields<S>>;
}
