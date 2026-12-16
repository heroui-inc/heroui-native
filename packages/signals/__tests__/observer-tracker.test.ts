import { batch, signal } from '../src';
import { countSubscribers } from '../src/testing';
import { createRenderTracker } from '../src/tracking';
it('deduplicates wide reads and notifies once per batch, including after reconnect', () => {
  const cells = Array.from({ length: 20 }, () => signal(0));
  const track = createRenderTracker();
  const snapshot = track(
    () => cells.reduce((sum, cell) => sum + cell.get() + cell.get(), 0),
    null
  );
  const notify = jest.fn();
  const disconnect = snapshot.subscribe(notify);
  expect(cells.every((cell) => countSubscribers(cell) === 1)).toBe(true);
  const start = snapshot.getSnapshot();
  batch(() => cells.forEach((cell) => cell.set(1)));
  expect(notify).toHaveBeenCalledTimes(1);
  const changed = snapshot.getSnapshot();
  expect(changed).not.toBe(start);
  disconnect();
  expect(cells.some(countSubscribers)).toBe(false);
  batch(() => cells.forEach((cell) => cell.set(2)));
  expect(notify).toHaveBeenCalledTimes(1);
  const stop = snapshot.subscribe(notify);
  expect(snapshot.getSnapshot()).not.toBe(changed);
  batch(() => cells.forEach((cell) => cell.set(3)));
  expect(notify).toHaveBeenCalledTimes(2);
  stop();
});

it('isolates speculative reads and never calls the render from getSnapshot', () => {
  const a = signal(1);
  const b = signal(1);
  const track = createRenderTracker();
  const read = jest.fn((cell: typeof a) => cell.get());
  const live = track(read, a);
  const before = live.getSnapshot();
  const notify = jest.fn();
  const stop = live.subscribe(notify);
  const pending = track(read, b);
  const other = pending.getSnapshot();
  b.set(2);
  expect(pending.getSnapshot()).not.toBe(other);
  expect(live.getSnapshot()).toBe(before);
  expect(notify).not.toHaveBeenCalled();
  expect(countSubscribers(b)).toBe(0);
  expect(() =>
    track(() => {
      b.get();
      throw Error('interrupted');
    }, null)
  ).toThrow('interrupted');
  a.set(2);
  expect(notify).toHaveBeenCalledTimes(1);
  expect(live.getSnapshot()).not.toBe(before);
  expect(read).toHaveBeenCalledTimes(2);
  stop();
});
