import { isSameValue, toggleValue } from '../checkbox-group.utils';

it('adds an option at the end and removes it, without changing the input', () => {
  const current = ['b', 'a'];

  expect(toggleValue(current, 'c')).toEqual(['b', 'a', 'c']);
  expect(toggleValue(current, 'b')).toEqual(['a']);
  expect(toggleValue([], '')).toEqual(['']);
  expect(current).toEqual(['b', 'a']);
});

it('compares selections by their entries', () => {
  expect(isSameValue(['a', 'b'], ['a', 'b'])).toBe(true);
  expect(isSameValue(['a', 'b'], ['b', 'a'])).toBe(false);
  expect(isSameValue(['a'], ['a', 'b'])).toBe(false);
  expect(isSameValue(undefined, undefined)).toBe(true);
  // An empty controlled value is not the same as an uncontrolled one
  expect(isSameValue(undefined, [])).toBe(false);
});
