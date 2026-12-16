import { batch, computed, signal, untracked, type Subscription } from '../src';

it('shares methods and disposes duplicate subscriptions independently', () => {
  const a = signal(0);
  const b = signal(1);
  expect(a.get).toBe(b.get);
  expect(computed(() => a.get()).get).toBe(computed(() => b.get()).get);
  const listener = jest.fn();
  const first = a.subscribe(listener);
  const second = a.subscribe(listener);
  expect(first.dispose).toBe(second.dispose);
  first.dispose();
  first.dispose();
  a.set(-0);
  a.set(NaN);
  a.set(NaN);
  second.dispose();
  a.set(0);
  expect(listener).toHaveBeenCalledTimes(2);
  // @ts-expect-error Never call a signal method without a receiver.
  computed(a.get);
});

it('shares a listener with independent context, including zero, and releases it', () => {
  const source = signal(1);
  const twice = computed(() => source.get() * 2);
  const hits: number[] = [];
  function record(value: number, id: number) {
    hits.push(value + id);
  }
  const first = source.subscribe(record, 0);
  const second = source.subscribe(record, 10);
  const third = twice.subscribe(record, 20);
  const normal = jest.fn();
  source.subscribe(normal);
  source.set(2);
  first.dispose();
  first.dispose();
  source.set(3);
  expect(hits).toEqual([2, 12, 24, 13, 26]);
  expect(normal).toHaveBeenLastCalledWith(3);
  second.dispose();
  third.dispose();
  const handle = source.subscribe((n, data) => hits.push(n + data.id), {
    id: 5,
  });
  source.set(4);
  expect(hits.at(-1)).toBe(9);
  handle.dispose();
  expect(handle).toMatchObject({ context: undefined, fn: null, dep: null });
});

it('keeps new listeners out of the active walk when its tail is removed', () => {
  const source = signal(0);
  const log: string[] = [];
  source.subscribe((value) => {
    log.push(`first ${value}`);
    if (value === 1) {
      source.subscribe((n) => log.push(`late ${n}`));
      tail.dispose();
      source.set(2);
    }
  });
  source.subscribe((n) => log.push(`middle ${n}`));
  const tail = source.subscribe(() => log.push('removed'));
  source.set(1);
  expect(log).toEqual(['first 1', 'middle 1', 'first 2', 'middle 2', 'late 2']);
});

it('stops when the next link is the old tail and gets removed', () => {
  const source = signal(0);
  const late = jest.fn();
  source.subscribe(() => {
    source.subscribe(late);
    tail.dispose();
  });
  const tail = source.subscribe(late);
  source.set(1);
  expect(late).not.toHaveBeenCalled();
  source.set(2);
  expect(late).toHaveBeenCalledTimes(1);
});

it('passes one published snapshot per round, including reentrant writes', () => {
  const input = signal(0);
  const output = computed(() => input.get() * 2);
  const inputs: number[] = [];
  const outputs: number[] = [];
  input.subscribe((value) => {
    if (value === 1) input.set(2);
  });
  input.subscribe((value) => inputs.push(value));
  output.subscribe((value) => outputs.push(value));
  expect(inputs).toEqual([]);
  expect(outputs).toEqual([]);
  input.set(1);
  batch(() => {
    input.set(3);
    input.set(4);
  });
  expect(inputs).toEqual([1, 2, 4]);
  expect(outputs).toEqual([4, 8]);
});

it('does not recheck unrelated observed inputs, but validates detached inputs', () => {
  const a = signal(1);
  const b = signal(0);
  const select = jest.fn(() => a.get() * 2);
  const node = computed(select);
  const handle = node.subscribe(() => {});
  // A check reads the source's stored value directly, not its public getter.
  const value = a as typeof a & { value: number };
  const access = jest.fn(() => 1);
  Object.defineProperty(value, 'value', { get: access, configurable: true });
  b.set(1);
  expect(node.get()).toBe(2);
  expect(access).not.toHaveBeenCalled();
  handle.dispose();
  b.set(2);
  expect(node.get()).toBe(2);
  expect(access).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledTimes(1);
});

it('peeks without capturing nested inputs and preserves equality cutoffs', () => {
  const a = signal(0);
  const b = signal(1);
  const ignored = computed(() => b.get() * 2);
  const parity = computed(
    () => ({ odd: a.get() % 2 }),
    (x, y) => x.odd === y.odd
  );
  const select = jest.fn(
    () => parity.get().odd + ignored.peek() + untracked(() => b.get())
  );
  const output = computed(select);
  const handle = output.subscribe(() => {});
  const before = parity.get();
  b.set(2);
  a.set(2);
  expect(parity.get()).toBe(before);
  expect(output.get()).toBe(3);
  expect(select).toHaveBeenCalledTimes(1);
  a.set(3);
  expect(output.get()).toBe(7);
  handle.dispose();
});

it.each([true, false])(
  'settles uneven paths and publishes once per batch (reverse %s)',
  (reverse) => {
    const a = signal(1);
    const short = computed(() => a.get() + 1);
    const mid = computed(() => a.get() * 2);
    const long = computed(() => mid.get() + 1);
    const sum = computed(() =>
      reverse ? long.get() + short.get() : short.get() + long.get()
    );
    const observed: number[] = [];
    const handle = sum.subscribe(() => observed.push(sum.get()));
    a.set(2);
    batch(() => {
      a.set(3);
      expect(sum.get()).toBe(11);
      batch(() => a.set(4));
      expect(sum.get()).toBe(14);
      expect(observed).toEqual([8]);
    });
    batch(() => {
      a.set(99);
      a.set(4);
    });
    expect(observed).toEqual([8, 14]);
    handle.dispose();
    a.set(5);
    expect(sum.get()).toBe(17);
  }
);

it('handles a paused walk when the next dependency moves to a different cell', () => {
  const a = signal(1);
  const b = signal(5);
  const flag = signal(false);
  const selected = computed(() => (flag.get() ? b.get() : a.get()));
  const listener = jest.fn();
  const first = a.subscribe(() => {
    first.dispose();
    flag.set(true);
    expect(selected.get()).toBe(5);
    a.subscribe(listener);
  });
  const values: number[] = [];
  const stop = selected.subscribe(() => values.push(selected.get()));
  const after = jest.fn();
  a.subscribe(after);
  a.set(2);
  expect(after).toHaveBeenCalledTimes(1);
  expect(listener).not.toHaveBeenCalled();
  b.set(7);
  a.set(3);
  expect(listener).toHaveBeenCalledTimes(1);
  expect(values).toEqual([5, 7]);
  stop.dispose();
});

it('promotes wide detached snapshots, shrinks them and reorders duplicate reads', () => {
  const cells = Array.from({ length: 80 }, (_, i) => signal(i));
  const width = signal(80);
  const flip = signal(false);
  const tail = computed(() => cells[79]!.get());
  const output = computed(() => {
    const n = width.get();
    const reverse = flip.get();
    let total = 0;
    for (let i = 0; i < n; i++) {
      const j = reverse ? n - 1 - i : i;
      total += cells[j]!.get() + cells[j]!.get();
    }
    return total + tail.get();
  });
  expect(output.get()).toBe(6399);
  cells[79]!.set(80);
  expect(output.get()).toBe(6402);
  width.set(6);
  expect(output.get()).toBe(110);
  width.set(80);
  expect(output.get()).toBe(6402);
  const listener = jest.fn();
  const handle = output.subscribe(listener);
  flip.set(true);
  expect(listener).not.toHaveBeenCalled();
  cells[79]!.set(81);
  expect(output.get()).toBe(6405);
  width.set(1);
  expect(output.get()).toBe(81);
  cells[50]!.set(90);
  expect(listener).toHaveBeenCalledTimes(2);
  width.set(80);
  expect(output.get()).toBe(6485);
  handle.dispose();
  cells[0]!.set(1);
  expect(output.get()).toBe(6487);
  expect(listener).toHaveBeenCalledTimes(3);
});

it('moves equal-valued links, skips dropped branches and resubscribes while queued', () => {
  const flag = signal(true);
  const a = signal(0);
  const b = signal(0);
  const select = jest.fn(() => (flag.get() ? a.get() : b.get()) + b.get());
  const node = computed(select);
  const listener = jest.fn();
  let handle: Subscription = node.subscribe(listener);
  flag.set(false);
  a.set(1);
  expect(select).toHaveBeenCalledTimes(2);
  expect(listener).not.toHaveBeenCalled();
  const other = b.subscribe(() => {
    handle.dispose();
    handle = node.subscribe(listener);
  });
  b.set(1);
  expect(listener).not.toHaveBeenCalled();
  other.dispose();
  b.set(2);
  expect(node.get()).toBe(4);
  expect(listener).toHaveBeenCalledTimes(1);
  handle.dispose();
});

it('drains remaining listeners after failures and recovers nested computations', () => {
  const input = signal(1);
  const child = computed(() => {
    if (input.get() < 0) throw new Error('negative');
    return input.get();
  });
  const node = computed(() => child.get() * 2);
  const observer = jest.fn();
  node.subscribe(observer);
  const bad = input.subscribe(() => {
    throw new Error('listener');
  });
  const good = jest.fn();
  input.subscribe(good);
  expect(() => input.set(-1)).toThrow('listener');
  expect(good).toHaveBeenCalledTimes(1);
  expect(() => node.get()).toThrow('negative');
  bad.dispose();
  input.set(2);
  expect(observer).toHaveBeenCalledTimes(1);
  expect(node.get()).toBe(4);
  const loop = computed((): number => loop.get());
  expect(() => loop.get()).toThrow('cycle');
});

it('matches plain evaluation through seeded reorders, batch pulls and remounts', () => {
  let seed = 142;
  function random(limit: number) {
    seed = (seed * 16807) % 2147483647;
    return seed % limit;
  }
  const cells = Array.from({ length: 32 }, (_, i) => signal(i));
  const values = cells.map((cell) => cell.peek());
  const keys = signal<number[]>([]);
  const sum = computed(() =>
    keys.get().reduce((n, i) => n + cells[i]!.get(), 0)
  );
  const result = computed(() => sum.get() + cells[0]!.get());
  const expected = () =>
    keys.peek().reduce((n, i) => n + values[i]!, values[0]!);
  const observed: number[] = [];
  const reference: number[] = [];
  let handle: Subscription | undefined;
  for (let step = 0; step < 500; step++) {
    if (step % 17 === 0) {
      if (handle) {
        handle.dispose();
        handle = undefined;
      } else handle = result.subscribe((n) => observed.push(n));
    }
    const before = expected();
    batch(() => {
      if (random(3) === 0) {
        keys.set(Array.from({ length: random(48) }, () => random(32)));
      }
      if (random(2)) expect(result.get()).toBe(expected());
      const index = random(32);
      const value = random(100);
      values[index] = value;
      cells[index]!.set(value);
    });
    const after = expected();
    if (handle && before !== after) reference.push(after);
    expect(result.get()).toBe(after);
    expect(observed.length).toBe(reference.length);
  }
  handle?.dispose();
  expect(observed).toEqual(reference);
});

it('distinguishes detached snapshots separated by a full revision block', () => {
  const source = signal(0);
  const child = computed(() => source.get() + 1);
  const parent = computed(() => child.get() * 2);
  const block = 2 ** 18;
  expect(parent.get()).toBe(2);
  for (let i = 1; i <= block; i++) source.set(i);
  expect(parent.get()).toBe((block + 1) * 2);
  const changed = jest.fn();
  const sub = parent.subscribe(changed);
  batch(() => {
    for (let i = 1; i <= block; i++) source.set(block + i);
  });
  source.set(0);
  expect(changed.mock.calls).toEqual([[(block * 2 + 1) * 2], [2]]);
  sub.dispose();
});
