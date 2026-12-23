import { getNextValue, isSameList, normalizeValue } from '../tag-group.utils';

describe('TagGroup selection', () => {
  it('toggles one tag in single mode', () => {
    expect(getNextValue(undefined, 'a', 'single')).toBe('a');
    expect(getNextValue('a', 'b', 'single')).toBe('b');
    expect(getNextValue('a', 'a', 'single')).toBeUndefined();
  });

  it('adds and removes tags in multiple mode', () => {
    expect(getNextValue(undefined, 'a', 'multiple')).toEqual(['a']);
    expect(getNextValue(['a'], 'b', 'multiple')).toEqual(['a', 'b']);
    expect(getNextValue(['a', 'b'], 'a', 'multiple')).toEqual(['b']);
  });

  it('returns the same value when selection is off', () => {
    const current = ['a'];
    expect(getNextValue(current, 'b', 'none')).toBe(current);
  });

  it('normalizes an empty multiple value to one shared empty array', () => {
    expect(normalizeValue(undefined, 'multiple')).toEqual([]);
    expect(normalizeValue(undefined, 'multiple')).toBe(
      normalizeValue(undefined, 'multiple')
    );
    expect(normalizeValue(undefined, 'single')).toBeUndefined();
  });

  it('compares disabled lists by content and order', () => {
    expect(isSameList(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(isSameList(['a'], ['a', 'b'])).toBe(false);
    expect(isSameList(['a', 'b'], ['b', 'a'])).toBe(false);
  });
});
