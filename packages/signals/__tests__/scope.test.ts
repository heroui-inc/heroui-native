import { batch, computed, createScope, signal } from '../src';
import { countSubscribers } from '../src/testing';
it('owns mixed sources and handlers without taking over other subscribers', () => {
  const a = signal(0);
  const b = signal('start');
  const other = jest.fn();
  const calls = jest.fn();
  const scope = createScope();
  scope.run((listen) => {
    listen(a, calls);
    listen(a, (value, id) => calls(value, id), 0);
    listen(b, calls);
    a.subscribe(other);
  });
  expect(countSubscribers(a)).toBe(2);
  a.set(1);
  b.set('next');
  expect(calls.mock.calls).toEqual([[1], [1, 0], ['next']]);
  scope.dispose();
  scope.dispose();
  a.set(2);
  b.set('done');
  expect(other).toHaveBeenCalledTimes(2);
  expect(calls).toHaveBeenCalledTimes(3);
  expect(countSubscribers(b)).toBe(0);
  expect(() => scope.subscribe(a, calls)).toThrow('Disposed');
});

it('revokes pending callbacks before yielding and removes all links after draining', () => {
  const queue: (() => void)[] = [];
  const scope = createScope((next) => queue.push(next));
  const cells = Array.from({ length: 3000 }, () => signal(0));
  const onValue = jest.fn();
  const root = signal(0);
  const derived = computed(() => root.get() + 1);
  scope.subscribe(derived, onValue);
  for (const cell of cells) scope.subscribe(cell, onValue);
  scope.dispose();
  scope.dispose();
  expect(queue).toHaveLength(1);
  expect(countSubscribers(root)).toBe(1);
  root.set(1);
  cells.forEach((cell) => cell.set(1));
  expect(onValue).not.toHaveBeenCalled();
  while (queue.length) queue.shift()?.();
  expect(countSubscribers(root)).toBe(0);
  expect(cells.some(countSubscribers)).toBe(false);
});

it.each([0, 1, 3, 4, 8])(
  'keeps one group after %i older listeners leave',
  (n) => {
    const root = signal(0);
    const older = Array.from({ length: n }, () => root.subscribe(jest.fn()));
    const scope = createScope();
    const calls = jest.fn();
    scope.subscribe(root, calls, 0);
    scope.subscribe(root, calls, 1);
    expect(countSubscribers(root)).toBe(n + 1);
    for (const link of older) link.dispose();
    const other = createScope();
    other.subscribe(root, calls, 3);
    scope.subscribe(root, calls, 2);
    expect(countSubscribers(root)).toBe(2);
    root.set(1);
    expect(calls.mock.calls).toEqual([
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ]);
    scope.dispose();
    other.dispose();
    expect(countSubscribers(root)).toBe(0);
  }
);

it('promotes entries across page boundaries without confusing array contexts with groups', () => {
  const tasks: (() => void)[] = [];
  const scope = createScope((task) => tasks.push(task));
  const cells = Array.from({ length: 2049 }, () => signal(0));
  const calls = jest.fn();
  cells.forEach((cell, i) => scope.subscribe(cell, calls, [i]));
  for (const i of [0, 1023, 1024, 2047, 2048]) {
    const cell = cells[i];
    if (!cell) throw Error('Missing cell');
    scope.subscribe(cell, calls, i);
    cell.set(1);
    expect(calls.mock.calls).toEqual([
      [1, [i]],
      [1, i],
    ]);
    calls.mockClear();
  }
  scope.dispose();
  while (tasks.length) tasks.shift()?.();
  expect(cells.some(countSubscribers)).toBe(false);
});

it('yields mid-page at the deadline and resumes from the remaining handle', () => {
  jest.useFakeTimers();
  try {
    const tasks: (() => void)[] = [];
    const scope = createScope((next) => tasks.push(next));
    const cells = Array.from({ length: 2049 }, () => signal(0));
    const callback = jest.fn();
    cells.forEach((cell) => scope.subscribe(cell, callback));
    const remaining = () => cells.filter(countSubscribers).length;
    scope.dispose();
    expect(remaining()).toBe(2048);
    const time = jest
      .spyOn(performance, 'now')
      .mockReturnValueOnce(0)
      .mockReturnValue(2);
    tasks.shift()?.();
    expect(remaining()).toBe(1920);
    expect(tasks).toHaveLength(1);
    cells.forEach((cell) => cell.set(1));
    expect(callback).not.toHaveBeenCalled();
    tasks.shift()?.();
    expect(remaining()).toBe(0);
    expect(tasks).toHaveLength(0);
    time.mockRestore();
  } finally {
    jest.useRealTimers();
  }
});

it('caps multi-page turns even when the host clock does not advance', () => {
  jest.useFakeTimers();
  try {
    const tasks: (() => void)[] = [];
    const scope = createScope((next) => tasks.push(next));
    const cells = Array.from({ length: 9 * 1024 + 1 }, () => signal(0));
    const callback = jest.fn();
    cells.forEach((cell) => scope.subscribe(cell, callback));
    scope.dispose();
    tasks.shift()?.();
    expect(cells.filter(countSubscribers)).toHaveLength(1024);
    tasks.shift()?.();
    expect(cells.some(countSubscribers)).toBe(false);
    expect(tasks).toHaveLength(0);
  } finally {
    jest.useRealTimers();
  }
});

it('finishes unlinking if the host refuses to schedule another turn', () => {
  const scope = createScope(() => {
    throw Error('scheduler unavailable');
  });
  const cells = Array.from({ length: 2050 }, () => signal(0));
  const callback = jest.fn();
  cells.forEach((cell) => scope.subscribe(cell, callback));
  expect(() => scope.dispose()).toThrow('scheduler unavailable');
  expect(cells.some(countSubscribers)).toBe(false);
});

it('uses host turns by default and preserves replacement owners during cleanup', () => {
  jest.useFakeTimers();
  try {
    const root = signal(0);
    const old = createScope();
    const stale = jest.fn();
    old.subscribe(root, stale);
    for (let i = 0; i < 2048; i++) old.subscribe(signal(i), stale);
    old.dispose();
    const current = createScope();
    const live = jest.fn();
    current.subscribe(root, live);
    expect(countSubscribers(root)).toBe(2);
    root.set(1);
    jest.runAllTimers();
    expect(countSubscribers(root)).toBe(1);
    root.set(2);
    expect(stale).not.toHaveBeenCalled();
    expect(live.mock.calls).toEqual([[1], [2]]);
    current.dispose();
    expect(countSubscribers(root)).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});

it('does not deliver to the rest of a disposed group or queued sources', () => {
  const a = signal(0);
  const b = signal(0);
  const scope = createScope();
  const stale = jest.fn();
  scope.subscribe(a, () => scope.dispose());
  scope.subscribe(a, stale);
  scope.subscribe(b, stale);
  batch(() => {
    a.set(1);
    b.set(1);
  });
  expect(stale).not.toHaveBeenCalled();
});

it('delivers a stable group snapshot and rethrows the first error', () => {
  const cell = signal(0);
  const scope = createScope();
  const later = jest.fn();
  const next = jest.fn();
  scope.subscribe(cell, (value) => {
    if (value === 1) {
      scope.subscribe(cell, later);
      throw Error('first');
    }
  });
  scope.subscribe(cell, next);
  expect(() => cell.set(1)).toThrow('first');
  expect(next).toHaveBeenCalledWith(1);
  expect(later).not.toHaveBeenCalled();
  cell.set(2);
  expect(later).toHaveBeenCalledWith(2);
  scope.dispose();
});

it('rolls back a failed setup and handles disposal while attaching a computed', () => {
  const root = signal(0);
  const scope = createScope();
  expect(() =>
    scope.run((listen) => {
      listen(root, jest.fn());
      throw Error('setup');
    })
  ).toThrow('setup');
  expect(countSubscribers(root)).toBe(0);
  const owner = createScope();
  const derived = computed(() => {
    owner.dispose();
    return root.get();
  });
  owner.subscribe(derived, jest.fn());
  expect(countSubscribers(root)).toBe(0);
});
