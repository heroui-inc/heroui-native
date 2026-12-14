import { batch, computed, keyedMembership, signal, type Source } from '../src';
import { countSubscribers } from '../src/testing';

it('publishes replacement arrays by identity without proxying mutations', () => {
  const initial = [1];
  const list = signal(initial);
  const seen: number[][] = [];
  list.subscribe((value) => seen.push(value));
  initial.push(2);
  list.set(initial);
  expect(seen).toEqual([]);
  list.set((items) => [...items]);
  expect(seen).toEqual([[1, 2]]);
  expect(seen[0]).toBe(list.peek());
  expect(seen[0]).not.toBe(initial);
});

it('stores a callback returned by an updater without calling it', () => {
  const next = jest.fn(() => 'next');
  const callback = signal<() => string>(() => 'initial');
  const seen = jest.fn();
  callback.subscribe(seen);
  callback.set(() => next);
  expect(next).not.toHaveBeenCalled();
  expect(seen).toHaveBeenCalledWith(next);
  expect(callback.get()()).toBe('next');
});

// Cross both the detached snapshot and duplicate indexing boundaries.
describe.each([0, 1, 6, 7, 8, 9, 16, 65])('%i sources in an array', (width) => {
  const setup = () => {
    const cells = Array.from({ length: width }, (_, i) => signal(i));
    const order = signal<readonly Source<number>[]>(cells);
    const values = computed(() => order.get().map((cell) => cell.get()));
    return { cells, order, values };
  };

  it('promotes a detached snapshot and releases all edges after shrinking', () => {
    const { cells, order, values } = setup();
    expect(values.get()).toEqual(cells.map((_, i) => i));
    expect(cells.every((cell) => !countSubscribers(cell))).toBe(true);
    const sub = values.subscribe(() => {});
    expect(cells.every((cell) => countSubscribers(cell) === 1)).toBe(true);
    order.set([]);
    expect(values.get()).toEqual([]);
    expect(cells.every((cell) => !countSubscribers(cell))).toBe(true);
    sub.dispose();
    expect(countSubscribers(order)).toBe(0);
  });

  it('retains one edge per distinct source through repeated reversed reads', () => {
    const { cells, order, values } = setup();
    const seen: number[][] = [];
    const sub = values.subscribe((v) => seen.push(v));
    const reversed = [...cells].reverse();
    batch(() => {
      order.set([...reversed, ...cells, ...reversed]);
      for (const cell of cells) cell.set((n) => n + 1);
    });
    const expected = cells.map((_, i) => i + 1);
    expect(seen).toEqual([
      [[...expected].reverse(), expected, [...expected].reverse()].flat(),
    ]);
    expect(cells.map(countSubscribers)).toEqual(cells.map(() => 1));
    sub.dispose();
    expect(cells.map(countSubscribers)).toEqual(cells.map(() => 0));
  });

  it('replaces equal-valued sources even when output equality suppresses delivery', () => {
    const { cells, order } = setup();
    const total = computed(() =>
      order.get().reduce((n, item) => n + item.get(), 0)
    );
    const seen = jest.fn();
    const sub = total.subscribe(seen);
    const added = signal(0);
    order.set([...cells.map((cell) => signal(cell.peek())), added]);
    cells.forEach((cell) => cell.set(-1));
    expect(seen).not.toHaveBeenCalled();
    added.set(1);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledWith(1 + (width * (width - 1)) / 2);
    sub.dispose();
  });
});

type Selection = string | readonly string[] | undefined;
const keys = Array.from({ length: 32 }, (_, i) => String(i));
const cases: Record<string, Selection> = {
  absent: undefined,
  empty: [],
  single: '0',
  blank: '',
  repeated: ['0', '0', ''],
  small: keys.slice(0, 7),
  beforeIndex: keys.slice(0, 15),
  indexed: keys.slice(0, 16),
  wide: keys,
};
const has = (s: Selection, key: string) =>
  typeof s === 'string' ? s === key : (s?.includes(key) ?? false);

describe.each(Object.entries(cases))('membership from %s', (_, initial) => {
  it('matches plain membership and only publishes flips across snapshot shapes', () => {
    const selection = keyedMembership<Selection>(initial);
    const watched = ['', '0', '6', '7', '15', '31', 'missing'];
    const actual: string[] = [];
    for (const key of watched) {
      selection.members
        .at(key)
        .subscribe((value) => actual.push(`${key}:${value}`));
    }
    for (const next of [cases.indexed, initial, ...Object.values(cases)]) {
      const prev = selection.peek();
      actual.length = 0;
      selection.set(next);
      expect(actual.sort()).toEqual(
        watched
          .filter((key) => has(prev, key) !== has(next, key))
          .map((key) => `${key}:${has(next, key)}`)
          .sort()
      );
      for (const key of watched)
        expect(selection.members.get(key)).toBe(has(next, key));
    }
  });

  it('exposes coherent projections inside source subscribers and to late readers', () => {
    const selection = keyedMembership<Selection>(initial);
    const zero = selection.members.at('0');
    const seen: boolean[][] = [];
    selection.source.subscribe((next) => {
      expect(next).toBe(selection.get());
      seen.push([zero.get(), selection.members.get('31')]);
    });
    batch(() => {
      selection.set(undefined);
      selection.set([...keys].reverse());
    });
    selection.set('31');
    expect(seen).toEqual([
      [true, true],
      [false, true],
    ]);
  });
});

it('does not treat removing one duplicate as removing the key from an indexed array', () => {
  const before = [...keys, '0'];
  const selection = keyedMembership<readonly string[]>(before);
  const zero = selection.members.at('0');
  const seen = jest.fn();
  zero.subscribe(seen);
  selection.members.hintToggle(before, keys, '0');
  selection.set(keys);
  expect(zero.get()).toBe(true);
  expect(seen).not.toHaveBeenCalled();
});
