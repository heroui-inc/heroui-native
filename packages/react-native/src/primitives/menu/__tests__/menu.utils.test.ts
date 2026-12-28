import { getNextValue, isSameValue, normalizeValue } from '../menu.utils';

it('preserves no-ops, including a required empty-string selection', () => {
  expect(getNextValue('', '', 'single', true)).toBe('');
  expect(getNextValue('', '', 'single')).toBeUndefined();
  expect(getNextValue('a', 'b', 'single', true)).toBe('b');
  const current = ['a'];
  expect(getNextValue(current, 'a', 'none')).toBe(current);
  expect(getNextValue(current, 'a', 'multiple', true)).toEqual([]);
  expect(getNextValue(current, '', 'multiple')).toEqual(['a', '']);
  expect(current).toEqual(['a']);
});

it('normalizes across modes and compares ordered arrays', () => {
  expect(normalizeValue(['', 'a'], 'single')).toBe('');
  expect(normalizeValue('', 'multiple')).toEqual(['']);
  expect(normalizeValue(undefined, 'multiple')).toEqual([]);
  expect(normalizeValue(['a'], 'none')).toBeUndefined();
  expect(isSameValue(['a'], ['a'])).toBe(true);
  expect(isSameValue(['a', 'b'], ['b', 'a'])).toBe(false);
});
