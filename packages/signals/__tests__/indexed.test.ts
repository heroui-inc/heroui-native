import {
  batch,
  computed,
  createIndexedScope,
  createScope,
  signal,
} from '../src';
import { countSubscribers } from '../src/testing';

it('stores page-local slots without per-cell links and preserves global IDs', () => {
  const cells = Array.from({ length: 1025 }, () => signal(0));
  const queue: (() => void)[] = [];
  const record = jest.fn();
  const owner = createIndexedScope(cells, record, (next) => queue.push(next));
  owner.register();
  const [first, second] = cells;
  const last = cells[1024];
  if (!first || !second || !last) throw Error('Missing cell');
  expect(first).toMatchObject({ subs: expect.any(Function), subsTail: 0 });
  expect(second).toMatchObject({ subs: expect.any(Function), subsTail: 1 });
  expect(last).toMatchObject({ subs: expect.any(Function), subsTail: 0 });
  last.set(1);
  expect(record).toHaveBeenCalledWith(1, 1024);
  owner.dispose();
  // The inline link on page zero is revoked but not yet physically gone.
  const replacement = createIndexedScope([first], record);
  replacement.register();
  first.set(2);
  expect(record.mock.calls).toEqual([
    [1, 1024],
    [2, 0],
  ]);
  while (queue.length) queue.shift()?.();
  expect(countSubscribers(first)).toBe(1);
  replacement.dispose();
  expect(cells.some(countSubscribers)).toBe(false);
});

it('promotes during dispatch without notifying a new listener in the current round', () => {
  const root = signal(0);
  const calls: string[] = [];
  const owner = createIndexedScope([root], (value) => {
    calls.push(`inline ${value}`);
    if (value === 1) {
      root.subscribe((next) => calls.push(`other ${next}`));
      root.set(2);
    }
  });
  owner.register();
  root.set(1);
  owner.dispose();
  root.set(3);
  expect(calls).toEqual(['inline 1', 'inline 2', 'other 2', 'other 3']);
});

it('keeps computed and scoped subscribers independent after promotion', () => {
  const root = signal(0);
  const calls = jest.fn();
  const owner = createIndexedScope([root], calls);
  owner.register();
  const derived = computed(() => root.get() * 2);
  const later = jest.fn();
  const handler = derived.subscribe(later);
  const scope = createScope();
  scope.subscribe(root, later, 'a');
  scope.subscribe(root, later, 'b');
  expect(countSubscribers(root)).toBe(3);
  owner.dispose();
  root.set(1);
  expect(calls).not.toHaveBeenCalled();
  expect(later.mock.calls).toEqual([[1, 'a'], [1, 'b'], [2]]);
  scope.dispose();
  handler.dispose();
  expect(countSubscribers(root)).toBe(0);
});

it('drains queued writes after an inline listener throws and can dispose inside delivery', () => {
  const a = signal(0);
  const b = signal(0);
  const seen: number[] = [];
  const owner = createIndexedScope([a, b], (_value, index) => {
    seen.push(index);
    if (index === 0) throw Error('inline');
    owner.dispose();
  });
  owner.register();
  expect(() =>
    batch(() => {
      a.set(1);
      b.set(1);
    })
  ).toThrow('inline');
  a.set(2);
  expect(seen).toEqual([0, 1]);
  expect(countSubscribers(a) + countSubscribers(b)).toBe(0);
});

it('registers once per position, including repeated sources and derived values', () => {
  const root = signal(1);
  const twice = computed(() => root.get() * 2);
  const record = jest.fn();
  const other = jest.fn();
  root.subscribe(other);
  const scope = createIndexedScope([root, root, twice], record);
  expect(scope.register()).toBe(true);
  expect(scope.step()).toBe(true);
  expect(scope.register()).toBe(true);
  root.set(3);
  expect(record.mock.calls).toEqual([
    [3, 0],
    [3, 1],
    [6, 2],
  ]);
  scope.dispose();
  scope.dispose();
  root.set(4);
  expect(other).toHaveBeenCalledTimes(2);
  expect(record).toHaveBeenCalledTimes(3);
  expect(countSubscribers(root)).toBe(1);
  expect(countSubscribers(twice)).toBe(0);
});

it('resumes a budgeted prefix without replaying earlier writes or duplicating links', () => {
  jest.useFakeTimers();
  try {
    const queue: (() => void)[] = [];
    const cells = Array.from({ length: 2051 }, () => signal(0));
    const record = jest.fn();
    const owner = createIndexedScope(cells, record, (next) => queue.push(next));
    const time = jest
      .spyOn(performance, 'now')
      .mockReturnValueOnce(0)
      .mockReturnValue(3);
    expect(owner.step()).toBe(false);
    cells.forEach((cell) => cell.set(1));
    expect(record).toHaveBeenCalledTimes(128);
    expect(record).toHaveBeenLastCalledWith(1, 127);
    expect(owner.register()).toBe(true);
    expect(record).toHaveBeenCalledTimes(128);
    cells.forEach((cell) => cell.set(2));
    expect(record).toHaveBeenCalledTimes(2179);
    expect(record).toHaveBeenLastCalledWith(2, 2050);
    owner.dispose();
    cells.forEach((cell) => cell.set(3));
    expect(record).toHaveBeenCalledTimes(2179);
    while (queue.length) queue.shift()?.();
    expect(cells.some(countSubscribers)).toBe(false);
    time.mockRestore();
  } finally {
    jest.useRealTimers();
  }
});

it('cancels a partially registered scope and drains exactly the attached pages', () => {
  jest.useFakeTimers();
  try {
    const cells = Array.from({ length: 9000 }, () => signal(0));
    const record = jest.fn();
    const owner = createIndexedScope(cells, record);
    expect(owner.step()).toBe(false);
    expect(cells.filter(countSubscribers)).toHaveLength(8192);
    owner.dispose();
    expect(() => owner.step()).toThrow('Disposed');
    cells.forEach((cell) => cell.set(1));
    expect(record).not.toHaveBeenCalled();
    jest.runAllTimers();
    expect(cells.some(countSubscribers)).toBe(false);
  } finally {
    jest.useRealTimers();
  }
});

it('handles an empty input and rolls back failed registration', () => {
  const empty = createIndexedScope([], jest.fn());
  expect(empty.register()).toBe(true);
  empty.dispose();
  const root = signal(0);
  const bad = computed<number>(() => {
    throw Error('bad selector');
  });
  const owner = createIndexedScope([root, bad], jest.fn());
  expect(() => owner.register()).toThrow('bad selector');
  expect(countSubscribers(root)).toBe(0);
  expect(() => owner.register()).toThrow('Disposed');
});

it('releases a link even when its selector revokes the scope during attachment', () => {
  const root = signal(0);
  let cancel: () => void = () => {};
  const stop = computed(() => {
    cancel();
    return root.get();
  });
  const owner = createIndexedScope([root, stop], jest.fn());
  cancel = owner.dispose;
  expect(owner.register()).toBe(false);
  expect(countSubscribers(root)).toBe(0);
  expect(countSubscribers(stop)).toBe(0);
});
