import { batch, computed, signal, subscriptionGroup } from '../src';
import { countSubscribers } from '../src/testing';
it('detaches one million contexts with one unlink and releases retained references', () => {
  const cell = signal(0);
  let hits = 0;
  const group = subscriptionGroup(cell, (_value, id: number) => {
    if (hits++ !== id) throw Error('Out of order');
  });
  for (let i = 0; i < 1000000; i++) group.add(i);
  expect(countSubscribers(cell)).toBe(1);
  cell.set(1);
  expect(hits).toBe(1000000);
  group.dispose();
  group.dispose();
  expect(group).toMatchObject({ link: null, contexts: null, handler: null });
  expect(cell).toMatchObject({ subs: null, subsTail: null });
  expect(() => group.add(0)).toThrow('Disposed');
  cell.set(2);
  expect(hits).toBe(1000000);
});

it('stops in-flight delivery, preserving neighbors and reentrant writes', () => {
  const cell = signal(0);
  const calls: number[] = [];
  cell.subscribe((n) => calls.push(-n));
  const group = subscriptionGroup(cell, (_n, id: number) => {
    calls.push(id);
    cell.set(2);
    group.dispose();
  });
  group.add(10);
  group.add(20);
  cell.subscribe((n) => calls.push(n));
  cell.set(1);
  expect(calls).toEqual([-1, 10, 1, -2, 2]);
});

it('defers additions during delivery and continues after a handler throws', () => {
  const cell = signal(0);
  const seen: number[] = [];
  const group = subscriptionGroup(cell, (n, id: number) => {
    seen.push(id);
    if (n === 1 && id === 0) {
      group.add(2);
      throw Error('first');
    }
  });
  group.add(0);
  group.add(1);
  expect(() => cell.set(1)).toThrow('first');
  cell.set(2);
  expect(seen).toEqual([0, 1, 0, 1, 2]);
});

it('drops queued computed work when the last group leaves a batch', () => {
  const source = signal(1);
  const twice = computed(() => source.get() * 2);
  const onValue = jest.fn();
  const group = subscriptionGroup(twice, onValue);
  group.add(1);
  batch(() => {
    source.set(2);
    group.dispose();
  });
  expect(onValue).not.toHaveBeenCalled();
  expect(countSubscribers(source)).toBe(0);
  expect(countSubscribers(twice)).toBe(0);
});
