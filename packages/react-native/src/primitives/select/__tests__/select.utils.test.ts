import {
  formatSelectedLabels,
  getKeys,
  getNextValue,
  isSameValue,
  normalizeValue,
} from '../select.utils';

const first = { value: '', label: 'Empty' };
const second = { value: '2', label: 'Two' };

it('preserves empty keys, labels and option order', () => {
  expect(getKeys(first)).toBe('');
  expect(getKeys([undefined, second, first])).toEqual(['2', '']);
  expect(normalizeValue(first, 'multiple')).toEqual([first]);
  expect(normalizeValue(undefined, 'multiple')).toEqual([]);
  expect(normalizeValue([second, first], 'single')).toBe(second);
  expect(isSameValue([{ ...first }], [first])).toBe(true);
  expect(isSameValue(first, { ...first, label: 'Renamed' })).toBe(false);
  expect(isSameValue([first, second], [second, first])).toBe(false);
  expect(isSameValue(first, [first])).toBe(false);
});

it('removes all matches without mutating the input and replaces a single option', () => {
  const options = [first, second, first];
  expect(getNextValue(options, first, 'multiple')).toEqual([second]);
  expect(options).toEqual([first, second, first]);
  expect(getNextValue(first, second, 'single')).toBe(second);
});

it('formats empty, single and multiple labels', () => {
  expect(formatSelectedLabels([])).toBeUndefined();
  expect(formatSelectedLabels(['One'])).toBe('One');
  expect(formatSelectedLabels(['One', 'Two', 'Three'])).toBe(
    'One, Two and Three'
  );
});
