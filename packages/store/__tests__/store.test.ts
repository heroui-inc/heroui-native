import { computed, signal, type Signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { createStore, debounce, resettable, toggle } from '../src';

it('keeps existing cells and adds methods without replacing set', () => {
  const enabled = signal(false);
  const set = enabled.set;
  const store = createStore({
    enabled: enabled.use(toggle).use(resettable),
    count: 1,
  })
    .computed(({ count }) => ({ double: () => count.get() * 2 }))
    .methods(({ count }) => ({ increment: () => count.set((n) => n + 1) }))
    .use(({ enabled: flag }) => ({ invert: flag.toggle }));
  expect(store.enabled).toBe(enabled);
  expect(store.enabled.set).toBe(set);
  store.invert();
  expect(enabled.get()).toBe(true);
  store.enabled.reset();
  expect(enabled.get()).toBe(false);
  store.increment();
  expect(store.double.get()).toBe(4);
  expect(() => enabled.use(() => ({ set: () => {} }))).toThrow('replace');
});

it('adds a typed third-party extension', () => {
  function increment(self: Signal<number>, step: number) {
    return { advance: () => self.set((n) => n + step) };
  }
  const page = signal(1).use(increment, 2);
  page.advance();
  expect(page.get()).toBe(3);
});

it('keeps delayed publication local, handles restart and cleans up', () => {
  jest.useFakeTimers();
  const store = createStore({ text: '', count: 1 }).computed(({ text }) => ({
    query: computed(() => text.get().trim()).use(debounce, 300),
  }));
  const notify = jest.fn();
  const sub = store.query.subscribe(notify);
  expect(countSubscribers(store.text)).toBe(0);
  const stop = store.query.start();
  try {
    store.text.set('a');
    jest.advanceTimersByTime(200);
    store.text.set(' b ');
    store.count.set(2);
    jest.advanceTimersByTime(299);
    expect(store.query.get()).toBe('');
    jest.advanceTimersByTime(1);
    expect(notify.mock.calls).toEqual([['b']]);
    store.text.set('c');
    stop();
    expect(countSubscribers(store.text)).toBe(0);
    jest.runAllTimers();
    expect(store.query.get()).toBe('b');
    const restart = store.query.start();
    expect(store.query.get()).toBe('c');
    restart();
  } finally {
    stop();
    sub.dispose();
    jest.useRealTimers();
  }
});

it('routes a single edit across 1,000 fields', () => {
  const initial: Record<string, number> = {};
  for (let i = 0; i < 1000; i++) initial['row' + i] = 0;
  const store = createStore(initial);
  const other = jest.fn(),
    first = jest.fn();
  const subs = Object.keys(initial).map((k) =>
    store[k]!.subscribe(k === 'row0' ? first : other)
  );
  store.row0!.set(1);
  expect(first).toHaveBeenCalledTimes(1);
  expect(other).not.toHaveBeenCalled();
  for (const sub of subs) sub.dispose();
});

export function checkTypes() {
  // @ts-expect-error boolean extension on a number
  signal(1).use(toggle);
  // @ts-expect-error computed values are read only
  computed(() => false).use(toggle);
  const query = computed(() => 'demo').use(debounce, 100);
  query.get().toUpperCase();
  // @ts-expect-error no setter on a projection
  query.set('x');
  // @ts-expect-error string output stays a string
  query.get().toFixed();
}

it('shares one debounce subscription and timer between active consumers', () => {
  jest.useFakeTimers();
  const source = signal(0);
  const delayed = source.use(debounce, 100);
  const first = delayed.start();
  const second = delayed.start();
  const timers = jest.spyOn(globalThis, 'setTimeout');
  try {
    expect(countSubscribers(source)).toBe(1);
    source.set(1);
    jest.advanceTimersByTime(60);
    source.set(2);
    source.set(3);
    expect(timers).toHaveBeenCalledTimes(1);
    first();
    first();
    expect(countSubscribers(source)).toBe(1);
    jest.advanceTimersByTime(99);
    expect(delayed.get()).toBe(0);
    jest.advanceTimersByTime(1);
    expect(delayed.get()).toBe(3);
    source.set(4);
    second();
    expect(jest.getTimerCount()).toBe(0);
    expect(countSubscribers(source)).toBe(0);
    expect(delayed.get()).toBe(3);
  } finally {
    first();
    second();
    timers.mockRestore();
    jest.useRealTimers();
  }
});

it('coalesces same-turn changes even at zero delay', () => {
  jest.useFakeTimers();
  const source = signal('');
  const delayed = source.use(debounce, 0);
  const stop = delayed.start();
  try {
    source.set('one');
    source.set('two');
    expect(delayed.get()).toBe('');
    jest.runAllTimers();
    expect(delayed.get()).toBe('two');
  } finally {
    stop();
    jest.useRealTimers();
  }
});

it('accepts the largest signed timer delay and rejects unsupported intervals', () => {
  const source = signal(0);
  const overflow = 2 ** 31;
  expect(() => source.use(debounce, overflow - 1)).not.toThrow();
  for (const ms of [-1, NaN, Infinity, overflow]) {
    expect(() => source.use(debounce, ms)).toThrow(RangeError);
  }
});

it('registers only own enumerable entries and keeps duplicate guards', () => {
  const initial = Object.create({ inherited: 1 });
  Object.defineProperty(initial, 'hidden', { value: 2 });
  initial.count = 3;
  const store = createStore(initial);
  expect(store.count.get()).toBe(3);
  expect('inherited' in store).toBe(false);
  expect('hidden' in store).toBe(false);
  expect(() => createStore({ use: 0 })).toThrow('Duplicate store member');
  expect(() => createStore({ count: 1 }).use(() => ({ count: 2 }))).toThrow(
    'Duplicate store member'
  );
  expect(() =>
    createStore({ count: 1 }).computed(() => ({ count: () => 2 }))
  ).toThrow('Duplicate store member');
  expect(() => createStore(JSON.parse('{"__proto__":1}'))).toThrow(
    'Duplicate store member'
  );
});
