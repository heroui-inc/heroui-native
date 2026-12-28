import { getNextValue } from '../accordion.utils';

describe('getNextValue', () => {
  describe('single selection', () => {
    it('opens an item and replaces it even when collapsing is disabled', () => {
      expect(getNextValue(undefined, 'a', 'single', false)).toBe('a');
      expect(getNextValue('a', 'b', 'single', false)).toBe('b');
    });

    it('only clears the current item when collapsing is enabled', () => {
      expect(getNextValue('a', 'a', 'single', true)).toBeUndefined();
      expect(getNextValue('a', 'a', 'single', false)).toBe('a');
    });
  });

  describe('multiple selection', () => {
    it('opens the first item and returns an empty array when the last one closes', () => {
      expect(getNextValue(undefined, 'a', 'multiple', true)).toEqual(['a']);
      expect(getNextValue(['a'], 'a', 'multiple', true)).toEqual([]);
    });

    it('preserves order and does not mutate the previous selection', () => {
      const current = ['a', 'b', 'c'];
      Object.freeze(current);

      expect(getNextValue(current, 'b', 'multiple', true)).toEqual(['a', 'c']);
      expect(getNextValue(current, 'd', 'multiple', false)).toEqual([
        'a',
        'b',
        'c',
        'd',
      ]);
    });

    it('returns the same reference when a collapse is blocked', () => {
      const current = ['a', 'b'];
      expect(getNextValue(current, 'a', 'multiple', false)).toBe(current);
    });

    it('preserves an empty-string key when switching from single selection', () => {
      expect(getNextValue('', 'b', 'multiple', true)).toEqual(['', 'b']);
      expect(getNextValue('', '', 'multiple', true)).toEqual([]);
    });
  });
});
