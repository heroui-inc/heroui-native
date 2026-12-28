import type { SelectionMode, TagGroupValue } from './tag-group.types';

export const NO_DISABLED_VALUES: readonly string[] = [];
const EMPTY_VALUES: string[] = [];

export function normalizeValue(
  value: TagGroupValue,
  mode: SelectionMode
): TagGroupValue {
  if (mode === 'none') return undefined;

  if (mode === 'single') return Array.isArray(value) ? value[0] : value;

  if (typeof value === 'string') return [value];

  return value ?? EMPTY_VALUES;
}

export function isSameList(
  first: readonly string[],
  second: readonly string[]
) {
  return (
    first === second ||
    (first.length === second.length &&
      first.every((value, index) => value === second[index]))
  );
}

export function isSameValue(first: TagGroupValue, second: TagGroupValue) {
  return (
    first === second ||
    (Array.isArray(first) && Array.isArray(second) && isSameList(first, second))
  );
}

export function getNextValue(
  current: TagGroupValue,
  value: string,
  mode: SelectionMode
): TagGroupValue {
  if (mode === 'none') return current;

  if (mode === 'single') return current === value ? undefined : value;

  const values =
    typeof current === 'string' ? [current] : (current ?? EMPTY_VALUES);

  return values.includes(value)
    ? values.filter((selected) => selected !== value)
    : values.concat(value);
}
