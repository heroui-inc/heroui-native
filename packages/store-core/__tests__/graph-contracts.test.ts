import {
  batch,
  computed,
  createIndexedScope,
  createScope,
  signal,
  subscriptionGroup,
  untracked,
  type Source,
} from '../src';
import { countSubscribers } from '../src/testing';

const modes = ['live', 'detached', 'batched'] as const;
describe.each(modes)('%s graph', (mode) => {
  function update(fn: () => void) {
    if (mode === 'batched') batch(fn);
    else fn();
  }
  function observe<T>(source: Source<T>) {
    const values: T[] = [];
    source.get();
    const link =
      mode === 'detached' ? undefined : source.subscribe((v) => values.push(v));
    return {
      check(expected: T[]) {
        expect(values).toEqual(link ? expected : []);
        link?.dispose();
      },
    };
  }

  it.each([0, 1, 2, 8, 31])(
    'settles a diamond with %i extra levels before delivery',
    (depth) => {
      const input = signal(1);
      let branch: Source<number> = input;
      for (let i = 0; i < depth; i++) {
        const prev = branch;
        branch = computed(() => prev.get() + 1);
      }
      const other = computed(() => input.get() * 2);
      const joined = computed(() => [other.get(), branch.get(), input.get()]);
      const watcher = observe(joined);
      const expected: number[][] = [];
      for (const value of [3, -1, 0]) {
        update(() => input.set(value));
        const snapshot = [2 * value, depth + value, value];
        expect(joined.peek()).toEqual(snapshot);
        expected.push(snapshot);
      }
      watcher.check(expected);
      expect(countSubscribers(input)).toBe(0);
    }
  );

  it('keeps the previous reference on equality and stops downstream evaluation', () => {
    const input = signal(1);
    const parity = computed(
      () => ({ odd: input.get() % 2 }),
      (a, b) => a.odd === b.odd
    );
    const select = jest.fn(() => parity.get().odd);
    const output = computed(select);
    const watcher = observe(output);
    const first = parity.get();
    update(() => input.set(3));
    expect(output.get()).toBe(1);
    expect(parity.get()).toBe(first);
    expect(select).toHaveBeenCalledTimes(1);
    update(() => input.set(4));
    expect(output.get()).toBe(0);
    watcher.check([0]);
  });

  it('restores tracking after a throwing untracked block', () => {
    const ignored = signal(0);
    const tracked = signal(1);
    const select = jest.fn(() => {
      try {
        untracked(() => {
          throw ignored.get();
        });
      } catch {
        return tracked.get();
      }
      return -1;
    });
    const result = computed(select);
    const watcher = observe(result);
    update(() => ignored.set(1));
    expect(result.get()).toBe(1);
    expect(select).toHaveBeenCalledTimes(1);
    update(() => tracked.set(2));
    expect(result.get()).toBe(2);
    watcher.check([2]);
  });

  it('recovers nested selectors after a failed branch without publishing a partial value', () => {
    const input = signal(1);
    const inner = computed(() => {
      const n = input.get();
      if (n < 0) throw new Error('negative');
      return n;
    });
    const outer = computed(() => inner.get() + 1);
    const watcher = observe(outer);
    expect(() => {
      update(() => input.set(-1));
      outer.get();
    }).toThrow('negative');
    expect(() => outer.peek()).toThrow('negative');
    update(() => input.set(2));
    expect(outer.get()).toBe(3);
    watcher.check([3]);
  });

  it('restores the previous snapshot after comparator failure', () => {
    const input = signal(1);
    const result = computed(
      () => input.get(),
      (a, b) => {
        if (b === 2) throw new Error('comparison');
        return a === b;
      }
    );
    const watcher = observe(result);
    expect(() => {
      update(() => input.set(2));
      result.get();
    }).toThrow('comparison');
    update(() => input.set(3));
    expect(result.get()).toBe(3);
    watcher.check([3]);
  });
});

describe.each(['get', 'peek'] as const)('cycle through %s', (read) => {
  it.each([1, 2, 3, 12])(
    'rejects a path of length %i and retries on the same revision',
    (depth) => {
      let cyclic = true;
      let root: Source<number>;
      const first = computed((): number => (cyclic ? root[read]() : 7));
      root = first;
      for (let i = 1; i < depth; i++) {
        const prev = root;
        root = computed(() => prev.get());
      }
      expect(() => root.get()).toThrow('Signal dependency cycle');
      cyclic = false;
      expect(root.get()).toBe(7);
      expect(countSubscribers(first)).toBe(0);
    }
  );
});

it.each([
  { name: 'NaN', before: NaN, after: NaN },
  { name: 'signed zero', before: 0, after: -0 },
  { name: 'equal strings', before: 'a', after: 'a' },
  { name: 'nullish', before: null, after: undefined },
  { name: 'objects', before: {}, after: {} },
  { name: 'symbols', before: Symbol('id'), after: Symbol('id') },
])(
  'uses Object.is for cells and computed results: $name',
  ({ before, after }) => {
    const input = signal<unknown>(before);
    const projection = computed(() => input.get());
    const direct = jest.fn();
    const derived = jest.fn();
    input.subscribe(direct);
    projection.subscribe(derived);
    input.set(after);
    const calls = Object.is(before, after) ? 0 : 1;
    expect(direct).toHaveBeenCalledTimes(calls);
    expect(derived).toHaveBeenCalledTimes(calls);
    expect(projection.get()).toBe(after);
  }
);

it('flushes the outer batch once even when a nested batch throws', () => {
  const input = signal(0);
  const output = computed(() => input.get() * 2);
  const seen: number[] = [];
  output.subscribe((v) => seen.push(v));
  expect(() =>
    batch(() => {
      input.set(1);
      batch(() => {
        input.set(2);
        expect(output.get()).toBe(4);
        expect(seen).toEqual([]);
        throw new Error('stop');
      });
    })
  ).toThrow('stop');
  input.set(3);
  expect(seen).toEqual([4, 6]);
});

type Listen = (
  source: Source<number>,
  callback: (value: number) => void
) => () => void;
const owners: Record<string, Listen> = {
  direct(source, fn) {
    const link = source.subscribe(fn);
    return () => link.dispose();
  },
  indexed(source, fn) {
    const owner = createIndexedScope([source], fn);
    owner.register();
    return () => owner.dispose();
  },
  grouped(source, fn) {
    const owner = subscriptionGroup(source, fn);
    owner.add(0);
    return () => owner.dispose();
  },
  scoped(source, fn) {
    const owner = createScope();
    owner.run((listen) => listen(source, fn));
    return () => owner.dispose();
  },
  derived(source, fn) {
    const link = computed(() => source.get()).subscribe(fn);
    return () => link.dispose();
  },
};

describe.each(Object.entries(owners))('%s delivery', (_, listen) => {
  it('revokes queued work without affecting another owner', () => {
    const input = signal(0);
    const seen = jest.fn();
    const stop = listen(input, seen);
    const neighbor = jest.fn();
    const sub = input.subscribe(neighbor);
    batch(() => {
      input.set(1);
      stop();
      stop();
    });
    expect(seen).not.toHaveBeenCalled();
    expect(neighbor).toHaveBeenCalledWith(1);
    sub.dispose();
    expect(countSubscribers(input)).toBe(0);
  });

  it('drains reentrant writes after a listener fails and remains reusable', () => {
    const input = signal(0);
    const seen: number[] = [];
    const stop = listen(input, (n) => {
      seen.push(n);
      if (n === 1) {
        input.set(2);
        throw new Error('handler');
      }
    });
    expect(() => input.set(1)).toThrow('handler');
    input.set(3);
    expect(seen).toEqual([1, 2, 3]);
    stop();
  });

  it('can replace itself during delivery without replaying the current value', () => {
    const input = signal(0);
    const seen: number[] = [];
    let stop = listen(input, () => {
      stop();
      stop = listen(input, (v) => seen.push(v));
    });
    input.set(1);
    input.set(2);
    stop();
    expect(seen).toEqual([2]);
    expect(countSubscribers(input)).toBe(0);
  });
});
