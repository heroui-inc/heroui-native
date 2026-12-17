import { batch, computed, isSignal, signal } from '../src';
import { countSubscribers } from '../src/testing';
import { differsFrom } from '../src/tracking';

it('compares with Object.is and keeps detached reads current', () => {
  const value = signal(-0);
  const changed = differsFrom(value, -0);
  expect(isSignal(changed)).toBe(true);
  expect(changed.get()).toBe(false);
  value.set(0);
  expect(changed.peek()).toBe(true);
  value.set(NaN);
  expect(differsFrom(value, NaN).get()).toBe(false);
  expect(countSubscribers(value)).toBe(0);
  expect(changed.use(() => ({ label: 'dirty' }))).toBe(changed);
});

it('tracks the boolean through nested reads and ignores peek', () => {
  const raw = signal('a');
  const message = computed(() => raw.get() || undefined);
  const invalid = differsFrom(message, undefined);
  const render = jest.fn(() => invalid.get());
  const display = computed(render);
  const detached = computed(() => invalid.peek());
  detached.get();
  const listener = jest.fn();
  const a = display.subscribe(listener);
  const b = invalid.subscribe(() => {});
  expect(countSubscribers(message)).toBe(1);
  raw.set('b');
  expect(render).toHaveBeenCalledTimes(1);
  batch(() => {
    raw.set('');
    expect(display.get()).toBe(false);
    raw.set('c');
  });
  expect(listener).not.toHaveBeenCalled();
  raw.set('');
  expect(listener.mock.calls).toEqual([[false]]);
  expect(detached.get()).toBe(true);
  a.dispose();
  expect(countSubscribers(message)).toBe(1);
  b.dispose();
  expect(countSubscribers(message)).toBe(0);
  expect(countSubscribers(raw)).toBe(0);
  raw.set('d');
  expect(invalid.get()).toBe(true);
});

it('can unlink and reconnect during publication without losing sibling links', () => {
  const input = signal(0);
  const flag = differsFrom(input, 0);
  const previous = input.subscribe(() => {});
  const log: boolean[] = [];
  const link = flag.subscribe((value) => {
    log.push(value);
    link.dispose();
    replacement = flag.subscribe((next) => log.push(next));
    input.set(0);
  });
  let replacement: ReturnType<typeof flag.subscribe> | undefined;
  const after = jest.fn();
  const sibling = input.subscribe(after);
  input.set(1);
  expect(log).toEqual([true, false]);
  expect(after.mock.calls).toEqual([[1], [0]]);
  replacement?.dispose();
  expect(countSubscribers(input)).toBe(2);
  previous.dispose();
  sibling.dispose();
  expect(countSubscribers(input)).toBe(0);
});

it('recovers after a selector fails on the first read', () => {
  const ready = signal(false);
  const source = computed(() => {
    if (!ready.get()) throw new Error('not ready');
    return 1;
  });
  const changed = differsFrom(source, 0);
  expect(() => changed.get()).toThrow('not ready');
  ready.set(true);
  expect(changed.get()).toBe(true);
  const link = changed.subscribe(() => {});
  expect(countSubscribers(source)).toBe(1);
  link.dispose();
  expect(countSubscribers(source)).toBe(0);
});
