import { computed, keyedMembership } from '../src';
import { countSubscribers } from '../src/testing';

it('tracks just the requested keys and publishes a coherent swap', () => {
  const initial = Array.from({ length: 30 }, (_, i) => `${i}`);
  const selection = keyedMembership(initial);
  const { members, source } = selection;
  const read = jest.fn(() => `${members.get('0')}/${members.get('30')}`);
  const state = computed(read);
  const notify = jest.fn();
  const handle = state.subscribe(notify);
  expect(state.get()).toBe('true/false');
  expect(countSubscribers(source)).toBe(0);
  expect(countSubscribers(members.at('0'))).toBe(1);
  selection.set([...initial].reverse());
  selection.set([...initial, '0', 'other']);
  expect(read).toHaveBeenCalledTimes(1);
  const snapshots: string[] = [];
  const watch = source.subscribe(() => snapshots.push(state.get()));
  selection.set([...initial.slice(1), '30']);
  expect(snapshots).toEqual(['false/true']);
  expect(notify).toHaveBeenCalledTimes(1);
  expect(notify).toHaveBeenCalledWith('false/true');
  watch.dispose();
  handle.dispose();
  expect(countSubscribers(members.at('0'))).toBe(0);
  expect(countSubscribers(members.at('30'))).toBe(0);
});

it('uses a toggle hint only for the exact accepted pair', () => {
  const start = Array.from({ length: 20 }, (_, i) => `${i}`);
  const selection = keyedMembership(start);
  const { members } = selection;
  const requested = [...start, 'x'];
  expect(members.get('x')).toBe(false);
  members.hintToggle(start, requested, 'x');
  selection.set(requested);
  expect(members.get('x')).toBe(true);
  expect(members.get('0')).toBe(true);
  members.hintToggle(requested, start, 'x');
  selection.set([...requested.slice(1), 'y']);
  expect(members.get('x')).toBe(true);
  expect(members.get('0')).toBe(false);
  expect(members.get('y')).toBe(true);
});
