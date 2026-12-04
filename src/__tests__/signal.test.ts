import {
  batch,
  bindAbortSignal,
  computed,
  createSelectionGetter,
  createSubscriber,
  effect,
  keyedComputed,
  keyedSelector,
  keyedSignal,
  linkSubscriber,
  shallowEqual,
  signal,
  subscribeSelection,
  unlinkSubscriber,
  type ChangedKeys,
  type ReadonlySignal,
} from '../helpers/internal/utils/signal';

describe('subscriptions', () => {
  it('notifies in subscription order', () => {
    const store = signal(0);
    const order: number[] = [];
    store.subscribe(() => order.push(1));
    store.subscribe(() => order.push(2));
    store.subscribe(() => order.push(3));
    store.set(1);
    expect(order).toEqual([1, 2, 3]);
  });

  it('skips a listener unsubscribed earlier in the same round', () => {
    const store = signal(0);
    const calls: string[] = [];
    let removeSecond = () => {};
    store.subscribe(() => {
      calls.push('first');
      removeSecond();
    });
    removeSecond = store.subscribe(() => calls.push('second'));
    store.subscribe(() => calls.push('third'));

    store.set(1);
    expect(calls).toEqual(['first', 'third']);
    calls.length = 0;
    store.set(2);
    expect(calls).toEqual(['first', 'third']);
  });

  it('calls a listener added during a round from the next round on', () => {
    const store = signal(0);
    const calls: string[] = [];
    let added = false;
    store.subscribe(() => {
      calls.push('first');
      if (!added) {
        added = true;
        store.subscribe(() => calls.push('late'));
      }
    });

    store.set(1);
    expect(calls).toEqual(['first']);
    store.set(2);
    expect(calls).toEqual(['first', 'first', 'late']);
  });

  it('runs writes made by a listener after the current round, not nested', () => {
    const a = signal(0);
    const b = signal(0);
    const calls: string[] = [];
    a.subscribe(() => {
      calls.push(`a1:${a.get()}`);
      b.set(a.get());
    });
    a.subscribe(() => calls.push(`a2:${a.get()}`));
    b.subscribe(() => calls.push(`b:${b.get()}`));

    a.set(1);
    // b's listener joins the same flush after a's listeners (alien-signals /
    // Vue order), instead of interrupting them.
    expect(calls).toEqual(['a1:1', 'a2:1', 'b:1']);
  });

  it('continues past a listener that unsubscribes itself', () => {
    const store = signal(0);
    const calls: string[] = [];
    let removeSelf = () => {};
    removeSelf = store.subscribe(() => {
      calls.push('self');
      removeSelf();
    });
    store.subscribe(() => calls.push('next'));

    store.set(1);
    store.set(2);
    expect(calls).toEqual(['self', 'next', 'next']);
  });

  it('unsubscribes in any order', () => {
    const store = signal(0);
    const calls: number[] = [];
    const removers = [0, 1, 2, 3, 4].map((n) =>
      store.subscribe(() => calls.push(n))
    );
    removers[0]!();
    removers[4]!();
    removers[2]!();
    store.set(1);
    expect(calls).toEqual([1, 3]);
    removers[1]!();
    removers[3]!();
    store.set(2);
    expect(calls).toEqual([1, 3]);
  });

  it('removes a subscription once even when unsubscribed twice', () => {
    const store = signal(0);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    store.subscribe(listener);

    unsubscribe();
    unsubscribe();
    store.set(1);
    // The second subscription of the same function stays.
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('signal', () => {
  it('reads, writes and notifies subscribers', () => {
    const store = signal(1);
    const listener = jest.fn();
    store.subscribe(listener);

    store.set(2);

    expect(store.get()).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('accepts an updater function', () => {
    const store = signal(1);
    store.set((prev) => prev + 1);
    expect(store.get()).toBe(2);
  });

  it('does not notify for an Object.is-equal value', () => {
    const state = { a: 1 };
    const store = signal(state);
    const listener = jest.fn();
    store.subscribe(listener);

    store.set(state);
    store.set((prev) => prev);

    expect(listener).not.toHaveBeenCalled();
  });

  it('stops notifying after unsubscribe', () => {
    const store = signal(0);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.set(1);

    expect(listener).not.toHaveBeenCalled();
  });

  it('tolerates a listener that unsubscribes another during notify', () => {
    const store = signal(0);
    const second = jest.fn();
    let unsubscribeSecond = () => {};
    store.subscribe(() => unsubscribeSecond());
    unsubscribeSecond = store.subscribe(second);

    store.set(1);

    // Removed before its turn: skipped in this round and the next.
    expect(second).not.toHaveBeenCalled();
    store.set(2);
    expect(second).not.toHaveBeenCalled();
  });
});

describe('batch', () => {
  it('notifies each store once with its final value', () => {
    const a = signal(0);
    const b = signal(0);
    const seen: Array<[number, number]> = [];
    a.subscribe(() => seen.push([a.get(), b.get()]));
    b.subscribe(() => seen.push([a.get(), b.get()]));

    batch(() => {
      a.set(1);
      a.set(2);
      b.set(3);
    });

    // One notification per store, and neither sees a half-applied state.
    expect(seen).toEqual([
      [2, 3],
      [2, 3],
    ]);
  });

  it('defers notifications until the outermost batch ends', () => {
    const store = signal(0);
    const listener = jest.fn();
    store.subscribe(listener);

    batch(() => {
      batch(() => store.set(1));
      expect(listener).not.toHaveBeenCalled();
      store.set(2);
    });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('flushes even when the batched function throws', () => {
    const store = signal(0);
    const listener = jest.fn();
    store.subscribe(listener);

    expect(() =>
      batch(() => {
        store.set(1);
        throw new Error('boom');
      })
    ).toThrow('boom');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('computed (two sources)', () => {
  it('recomputes only when a source changes', () => {
    const first = signal('ab');
    const second = signal(1);
    const combine = jest.fn((text: string, n: number) => ({ text, n }));
    const combined = computed([first, second], combine);

    const value = combined.get();
    expect(value).toEqual({ text: 'ab', n: 1 });
    expect(combined.get()).toBe(value);
    expect(combine).toHaveBeenCalledTimes(1);

    second.set(2);
    expect(combined.get()).toEqual({ text: 'ab', n: 2 });
    first.set('abc');
    expect(combined.get()).toEqual({ text: 'abc', n: 2 });
    expect(combine).toHaveBeenCalledTimes(3);
  });

  it('notifies on changes of either source until unsubscribed', () => {
    const first = signal(0);
    const second = signal(0);
    const combined = computed([first, second], (a, b) => a + b);
    const listener = jest.fn();
    const unsubscribe = combined.subscribe(listener);

    first.set(1);
    second.set(1);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    first.set(2);
    second.set(2);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('computed (one source)', () => {
  it('returns the same reference until the source changes', () => {
    const source = signal({ a: { x: 1 }, b: 2 });
    const derived = computed([source], (state) => state.a);

    const first = derived.get();
    expect(derived.get()).toBe(first);

    source.set((prev) => ({ ...prev, b: 3 }));
    // Same slice reference, re-selected from the new source state.
    expect(derived.get()).toBe(first);

    source.set((prev) => ({ ...prev, a: { x: 2 } }));
    expect(derived.get()).toEqual({ x: 2 });
  });
});

describe('createSelectionGetter', () => {
  it('recomputes only when the store value changes', () => {
    const store = signal({ count: 1 });
    const selector = jest.fn((state: { count: number }) => state.count);
    const get = createSelectionGetter(
      store.get,
      selector,
      Object.is,
      () => null
    );

    get();
    get();
    expect(selector).toHaveBeenCalledTimes(1);

    store.set({ count: 2 });
    expect(get()).toBe(2);
    expect(selector).toHaveBeenCalledTimes(2);
  });

  it('keeps the previous reference when the selection is equal', () => {
    const store = signal({ selected: 3, other: 0 });
    const get = createSelectionGetter(
      store.get,
      (state) => ({ isSelected: state.selected === 3 }),
      shallowEqual,
      () => null
    );

    const first = get();
    store.set((prev) => ({ ...prev, other: 1 }));

    // Unrelated write: equal selection, same reference, so no re-render.
    expect(get()).toBe(first);
  });

  it('reuses the last rendered selection for a rebuilt getter', () => {
    const store = signal(5);
    const previous = { value: { even: false } };
    // A new getter, as for an inline selector on the next render.
    const get = createSelectionGetter(
      store.get,
      (state) => ({ even: state % 2 === 0 }),
      shallowEqual,
      () => previous
    );

    expect(get()).toBe(previous.value);
  });

  it('models row selection: only flipped rows change', () => {
    const store = signal(0);
    const rows = [0, 1, 2, 3].map((index) =>
      createSelectionGetter(
        store.get,
        (selected) => selected === index,
        Object.is,
        () => null
      )
    );
    const before = rows.map((get) => get());

    store.set(2);
    const after = rows.map((get) => get());

    const changed = rows
      .map((_, index) => index)
      .filter((index) => before[index] !== after[index]);
    expect(changed).toEqual([0, 2]);
  });
});

describe('shallowEqual', () => {
  it('compares one level deep', () => {
    expect(shallowEqual({ a: 1, b: 'x' }, { a: 1, b: 'x' })).toBe(true);
    expect(shallowEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(shallowEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(shallowEqual({ a: { x: 1 } }, { a: { x: 1 } })).toBe(false);
    expect(shallowEqual([1, 2], [1, 2])).toBe(true);
    expect(shallowEqual([1], { 0: 1 })).toBe(false);
    expect(shallowEqual(null, null)).toBe(true);
    expect(shallowEqual(null, {})).toBe(false);
  });
});

describe('subscribeSelection', () => {
  it('fires only when the selected slice changes, with next and previous', () => {
    const store = signal({ a: 1, b: 1 });
    const listener = jest.fn();
    const unsubscribe = subscribeSelection(store, (s) => s.a, listener);

    store.set({ a: 1, b: 2 });
    expect(listener).not.toHaveBeenCalled();

    store.set({ a: 2, b: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(2, 1);

    unsubscribe();
    store.set({ a: 3, b: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('uses the value at subscribe time as the first previous value', () => {
    const store = signal(1);
    store.set(5);
    const listener = jest.fn();
    subscribeSelection(store, (s) => s, listener);
    store.set(6);
    expect(listener).toHaveBeenCalledWith(6, 5);
  });
});

describe('keyedSelector', () => {
  const setup = (rows: number) => {
    const store = signal(0);
    const selector = keyedSelector(store, (index: number) => index);
    const listeners = Array.from({ length: rows }, () => jest.fn());
    const unsubscribes = listeners.map((listener, key) =>
      selector.subscribe(key, listener)
    );
    return { store, selector, listeners, unsubscribes };
  };

  it('reports whether a key is selected', () => {
    const { store, selector } = setup(3);
    expect(selector.isSelected(0)).toBe(true);
    expect(selector.isSelected(1)).toBe(false);
    store.set(2);
    expect(selector.isSelected(0)).toBe(false);
    expect(selector.isSelected(2)).toBe(true);
  });

  it('wakes only the previous and the next key', () => {
    const { store, listeners } = setup(20);
    store.set(7);
    listeners.forEach((listener, key) => {
      expect(listener).toHaveBeenCalledTimes(key === 0 || key === 7 ? 1 : 0);
    });
  });

  it('wakes nobody when the source changes but the key does not', () => {
    const store = signal({ index: 1, other: 'a' });
    const selector = keyedSelector(store, (s) => s.index);
    const listener = jest.fn();
    selector.subscribe(1, listener);
    store.set({ index: 1, other: 'b' });
    expect(listener).not.toHaveBeenCalled();
  });

  it('tracks the key from the first subscription, not from creation', () => {
    const store = signal(0);
    const selector = keyedSelector(store, (index: number) => index);
    store.set(3);
    const previous = jest.fn();
    const next = jest.fn();
    selector.subscribe(3, previous);
    selector.subscribe(4, next);
    store.set(4);
    expect(previous).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('subscribes to the source only while a key has a listener', () => {
    const store = signal(0);
    const subscribe = jest.spyOn(store, 'subscribe');
    const selector = keyedSelector(store, (index: number) => index);
    const off1 = selector.subscribe(0, jest.fn());
    const off2 = selector.subscribe(1, jest.fn());
    expect(subscribe).toHaveBeenCalledTimes(1);

    off1();
    off1();
    off2();
    const late = jest.fn();
    store.set(1);
    selector.subscribe(1, late);
    expect(subscribe).toHaveBeenCalledTimes(2);
    store.set(0);
    expect(late).toHaveBeenCalledTimes(1);
  });

  it('stops waking a key after unsubscribe', () => {
    const { store, listeners, unsubscribes } = setup(3);
    unsubscribes[1]!();
    store.set(1);
    expect(listeners[1]).not.toHaveBeenCalled();
    expect(listeners[0]).toHaveBeenCalledTimes(1);
  });

  it('notifies once per batch with the final key', () => {
    const { store, listeners } = setup(5);
    batch(() => {
      store.set(2);
      store.set(3);
    });
    expect(listeners[0]).toHaveBeenCalledTimes(1);
    expect(listeners[2]).not.toHaveBeenCalled();
    expect(listeners[3]).toHaveBeenCalledTimes(1);
  });
});

describe('keyedComputed', () => {
  /**
   * A range highlight over 100 keys: each key's value is "inside the
   * range". `changedKeys` names the keys between the old and new ends.
   */
  type Range = { start: number; end: number };
  const inside = (state: Range, key: number) =>
    key >= state.start && key <= state.end;
  const rangeDiff = (a: Range, b: Range) => {
    const keys: number[] = [];
    for (
      let key = Math.min(a.start, b.start);
      key <= Math.max(a.end, b.end);
      key += 1
    ) {
      keys.push(key);
    }
    return keys;
  };

  const setup = (
    changedKeys: (a: Range, b: Range) => ChangedKeys<number> = rangeDiff
  ) => {
    const store = signal<Range>({ start: 10, end: 12 });
    const select = jest.fn(inside);
    const selector = keyedComputed(store, select, changedKeys);
    const listeners = Array.from({ length: 100 }, () => jest.fn());
    listeners.forEach((listener, key) => selector.subscribe(key, listener));
    select.mockClear();
    return { store, select, selector, listeners };
  };

  it('notifies only the keys whose value changed', () => {
    const { store, listeners } = setup();
    store.set({ start: 11, end: 14 });
    const notified = listeners.flatMap((listener, key) =>
      listener.mock.calls.length > 0 ? [key] : []
    );
    // 10 leaves the range, 13 and 14 enter; 11 and 12 stay inside.
    expect(notified).toEqual([10, 13, 14]);
    listeners.forEach((listener) =>
      expect(listener.mock.calls.length).toBeLessThanOrEqual(1)
    );
  });

  it('runs the selector only for the keys `changedKeys` names', () => {
    const { store, select } = setup();
    store.set({ start: 11, end: 14 });
    expect(select.mock.calls.map(([, key]) => key)).toEqual([
      10, 11, 12, 13, 14,
    ]);
  });

  it('trusts `changedKeys`: keys it leaves out keep their value', () => {
    const { store, selector, listeners } = setup(() => [10]);
    store.set({ start: 11, end: 14 });
    expect(listeners[10]).toHaveBeenCalledTimes(1);
    expect(listeners[13]).not.toHaveBeenCalled();
    // The cached value of an unnamed key is not recomputed.
    expect(selector.get(13)).toBe(false);
  });

  it('accepts a predicate, tested against the subscribed keys', () => {
    const predicate = jest.fn((key: number) => key >= 10 && key <= 14);
    const { store, select, listeners } = setup(() => predicate);
    store.set({ start: 11, end: 14 });
    expect(predicate).toHaveBeenCalledTimes(100);
    expect(select).toHaveBeenCalledTimes(5);
    expect(listeners[10]).toHaveBeenCalledTimes(1);
    expect(listeners[14]).toHaveBeenCalledTimes(1);
  });

  it("recomputes every subscribed key for 'all'", () => {
    const { store, select, listeners } = setup(() => 'all');
    store.set({ start: 50, end: 50 });
    expect(select).toHaveBeenCalledTimes(100);
    expect(listeners[50]).toHaveBeenCalledTimes(1);
    expect(listeners[11]).toHaveBeenCalledTimes(1);
    expect(listeners[60]).not.toHaveBeenCalled();
  });

  it('get returns cached values for subscribed keys and fresh ones otherwise', () => {
    const store = signal<Range>({ start: 10, end: 12 });
    const select = jest.fn(inside);
    const selector = keyedComputed(store, select, rangeDiff);
    // Without listeners: always computed from the current state.
    expect(selector.get(11)).toBe(true);
    store.set({ start: 0, end: 0 });
    expect(selector.get(11)).toBe(false);

    selector.subscribe(11, jest.fn());
    select.mockClear();
    expect(selector.get(11)).toBe(false);
    expect(select).not.toHaveBeenCalled();
  });

  it('reuses a value read during render when the key subscribes', () => {
    const store = signal<Range>({ start: 10, end: 12 });
    const select = jest.fn(inside);
    const selector = keyedComputed(store, select, rangeDiff);
    selector.subscribe(0, jest.fn());
    select.mockClear();

    selector.get(11);
    selector.get(11);
    selector.subscribe(11, jest.fn());

    expect(select).toHaveBeenCalledTimes(1);
  });

  it('notifies once per batch, against the state before the batch', () => {
    const { store, listeners } = setup();
    batch(() => {
      store.set({ start: 20, end: 20 });
      store.set({ start: 10, end: 13 });
    });
    expect(listeners[13]).toHaveBeenCalledTimes(1);
    expect(listeners[20]).not.toHaveBeenCalled();
    expect(listeners[10]).not.toHaveBeenCalled();
  });

  it('subscribes to the source only while a key has a listener', () => {
    const store = signal<Range>({ start: 10, end: 12 });
    const subscribe = jest.spyOn(store, 'subscribe');
    const selector = keyedComputed(store, inside, rangeDiff);
    const off1 = selector.subscribe(1, jest.fn());
    const off2 = selector.subscribe(1, jest.fn());
    expect(subscribe).toHaveBeenCalledTimes(1);
    off1();
    off1();
    off2();
    const late = jest.fn();
    store.set({ start: 0, end: 5 });
    selector.subscribe(1, late);
    expect(subscribe).toHaveBeenCalledTimes(2);
    // The late key starts from the state at its subscription (inside).
    store.set({ start: 3, end: 5 });
    expect(late).toHaveBeenCalledTimes(1);
  });
});

describe('keyedSignal', () => {
  it('notifies only the subscribers of the written key', () => {
    const cells = keyedSignal((_key: number) => false);
    const row1 = jest.fn();
    const row2 = jest.fn();
    cells.subscribe(1, row1);
    cells.subscribe(2, row2);

    cells.set(1, true);
    expect(cells.get(1)).toBe(true);
    expect(cells.get(2)).toBe(false);
    expect(row1).toHaveBeenCalledTimes(1);
    expect(row2).not.toHaveBeenCalled();
  });

  it('returns a stable initial value per key', () => {
    const cells = keyedSignal((key: string) => ({ key }));
    const first = cells.get('a');
    // useSyncExternalStore requires the same reference until a write.
    expect(cells.get('a')).toBe(first);
    expect(cells.get('b')).not.toBe(first);
  });

  it('skips equal writes and accepts an updater', () => {
    const cells = keyedSignal((_key: number) => 0);
    const listener = jest.fn();
    cells.subscribe(1, listener);

    cells.set(1, 0);
    expect(listener).not.toHaveBeenCalled();
    cells.set(1, (prev) => prev + 2);
    expect(cells.get(1)).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('notifies each written key once per batch, with its final value', () => {
    const cells = keyedSignal((_key: number) => 0);
    const seen: number[] = [];
    cells.subscribe(1, () => seen.push(cells.get(1)));
    const other = jest.fn();
    cells.subscribe(2, other);

    batch(() => {
      cells.set(1, 1);
      cells.set(1, 2);
      cells.set(1, 3);
    });
    expect(seen).toEqual([3]);
    expect(other).not.toHaveBeenCalled();
  });

  it('stops notifying after unsubscribe', () => {
    const cells = keyedSignal((_key: number) => 0);
    const listener = jest.fn();
    const unsubscribe = cells.subscribe(1, listener);

    unsubscribe();
    cells.set(1, 1);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('graph: computed values', () => {
  it('wakes subscribers only when the derived value changes (cut-off)', () => {
    const source = signal(1);
    const select = jest.fn((n: number) => n > 0);
    const isPositive = computed([source], select);
    const listener = jest.fn();
    isPositive.subscribe(listener);

    source.set(2);
    source.set(3);
    // Recomputed, but still `true`: nobody woken.
    expect(listener).not.toHaveBeenCalled();
    source.set(-1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(isPositive.get()).toBe(false);
  });

  it('computes a diamond once per change, never from half-updated inputs', () => {
    const a = signal(1);
    const b = computed([a], (n) => n + 1);
    const c = computed([a], (n) => n * 2);
    const seen: Array<[number, number]> = [];
    const d = computed([b, c], (x, y) => {
      seen.push([x, y]);
      return x + y;
    });
    const values: number[] = [];
    d.subscribe(() => values.push(d.get()));
    expect(seen).toEqual([[2, 2]]);

    a.set(2);
    expect(seen).toEqual([
      [2, 2],
      [3, 4],
    ]);
    expect(values).toEqual([7]);
  });

  it('stays lazy: nothing computes until read', () => {
    const source = signal(1);
    const select = jest.fn((n: number) => n * 2);
    const doubled = computed([source], select);
    source.set(2);
    source.set(3);
    expect(select).not.toHaveBeenCalled();
    expect(doubled.get()).toBe(6);
    expect(doubled.get()).toBe(6);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it('chains computeds and cuts off in the middle', () => {
    const source = signal(1);
    const sign = computed([source], (n) => Math.sign(n));
    const label = computed([sign], (s) => (s > 0 ? 'positive' : 'other'));
    const listener = jest.fn();
    label.subscribe(listener);

    source.set(5);
    expect(listener).not.toHaveBeenCalled();
    source.set(-5);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(label.get()).toBe('other');
  });

  it('follows its sources only while observed', () => {
    const source = signal(0);
    const subscribe = jest.spyOn(source, 'subscribe');
    const doubled = computed([source], (n) => n * 2);
    const unsubscribe = doubled.subscribe(() => {});
    unsubscribe();
    source.set(1);
    expect(doubled.get()).toBe(2);
    // Our stores link directly, without their public subscribe.
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('works over a store this module did not create', () => {
    let value = 1;
    const listeners = new Set<() => void>();
    const foreign: ReadonlySignal<number> = {
      get: () => value,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    const doubled = computed([foreign], (n) => n * 2);
    const listener = jest.fn();
    const unsubscribe = doubled.subscribe(listener);
    expect(listeners.size).toBe(1);

    value = 2;
    listeners.forEach((l) => l());
    expect(listener).toHaveBeenCalledTimes(1);
    expect(doubled.get()).toBe(4);
    unsubscribe();
    expect(listeners.size).toBe(0);
  });
});

describe('graph: subscribers with several sources', () => {
  it('runs once per round however many of its sources changed', () => {
    const a = signal(0);
    const b = signal(0);
    const sub = createSubscriber();
    const listener = jest.fn();
    linkSubscriber(sub, [a, b], listener);

    batch(() => {
      a.set(1);
      b.set(1);
    });
    expect(listener).toHaveBeenCalledTimes(1);
    a.set(2);
    expect(listener).toHaveBeenCalledTimes(2);

    unlinkSubscriber(sub);
    a.set(3);
    b.set(3);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('skips a computed source whose value did not change', () => {
    const query = signal('a');
    const isEmpty = computed([query], (q) => q.length === 0);
    const other = signal(0);
    const sub = createSubscriber();
    const listener = jest.fn();
    linkSubscriber(sub, [isEmpty, other], listener);

    query.set('ab');
    expect(listener).not.toHaveBeenCalled();
    query.set('');
    expect(listener).toHaveBeenCalledTimes(1);
    other.set(1);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('replaces its links when linked again', () => {
    const a = signal(0);
    const b = signal(0);
    const sub = createSubscriber();
    const listener = jest.fn();
    linkSubscriber(sub, [a], listener);
    linkSubscriber(sub, [b], listener);

    a.set(1);
    expect(listener).not.toHaveBeenCalled();
    b.set(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('keyed tables', () => {
  it('keeps one node per key for small integers, large numbers and strings', () => {
    const cells = keyedSignal((key: number | string) => String(key));
    expect(cells.at(3)).toBe(cells.at(3));
    expect(cells.at(2_460_000)).toBe(cells.at(2_460_000));
    expect(cells.at('x')).toBe(cells.at('x'));
    expect(cells.at(1.5)).toBe(cells.at(1.5));
    expect(cells.at(-1)).not.toBe(cells.at(1));
    cells.set(2_460_000, 'jd');
    expect(cells.get(2_460_000)).toBe('jd');
    expect(cells.get(3)).toBe('3');
  });
});

describe('signal / computed / effect', () => {
  it('computes from any number of declared sources', () => {
    const price = signal(2);
    const quantity = signal(3);
    const discount = signal(1);
    const fn = jest.fn((p: number, q: number, d: number) => p * q - d);
    const total = computed([price, quantity, discount], fn);
    expect(total.get()).toBe(5);

    const listener = jest.fn();
    total.subscribe(listener);
    quantity.set(4);
    expect(total.get()).toBe(7);
    expect(listener).toHaveBeenCalledTimes(1);
    // 2 * 4 - 1 = 7, then 2 * 4 - 1 with discount 1 again: no change.
    discount.set(1);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('runs an effect now and once per round, with cleanup', () => {
    const a = signal(1);
    const b = signal(10);
    const runs: number[] = [];
    const cleanups: number[] = [];
    const dispose = effect([a, b], (x, y) => {
      runs.push(x + y);
      return () => cleanups.push(x + y);
    });
    expect(runs).toEqual([11]);

    batch(() => {
      a.set(2);
      b.set(20);
    });
    expect(runs).toEqual([11, 22]);
    expect(cleanups).toEqual([11]);

    dispose();
    expect(cleanups).toEqual([11, 22]);
    a.set(3);
    expect(runs).toEqual([11, 22]);
  });

  it('skips an effect whose computed source did not change', () => {
    const query = signal('a');
    const isEmpty = computed([query], (q) => q.length === 0);
    const runs = jest.fn();
    effect([isEmpty], runs);
    query.set('ab');
    query.set('abc');
    expect(runs).toHaveBeenCalledTimes(1);
    query.set('');
    expect(runs).toHaveBeenCalledTimes(2);
  });
});

describe('bindAbortSignal', () => {
  it('unsubscribes once, on abort or manually, and detaches from the signal', () => {
    const store = signal(0);
    const listener = jest.fn();
    const controller = new AbortController();
    const unsubscribe = bindAbortSignal(
      store.subscribe(listener),
      controller.signal
    );
    store.set(1);
    controller.abort();
    store.set(2);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();

    const other = new AbortController();
    const remove = jest.spyOn(other.signal, 'removeEventListener');
    const release = bindAbortSignal(store.subscribe(listener), other.signal);
    release();
    release();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('subscribes nothing for an already aborted signal', () => {
    const store = signal(0);
    const listener = jest.fn();
    const controller = new AbortController();
    controller.abort();
    bindAbortSignal(store.subscribe(listener), controller.signal);
    store.set(1);
    expect(listener).not.toHaveBeenCalled();
  });
});
