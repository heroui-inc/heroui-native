import type { GroupSelectionMode, MenuGroupValue } from './menu.types';

export const NO_DISABLED_VALUES: readonly string[] = [];
const EMPTY_VALUES: string[] = [];

export function normalizeValue(
  value: MenuGroupValue,
  mode: GroupSelectionMode
): MenuGroupValue {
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

export function isSameValue(first: MenuGroupValue, second: MenuGroupValue) {
  return (
    first === second ||
    (Array.isArray(first) && Array.isArray(second) && isSameList(first, second))
  );
}

export function getNextValue(
  current: MenuGroupValue,
  value: string,
  mode: GroupSelectionMode,
  disallowEmptySelection = false
): MenuGroupValue {
  if (mode === 'none') return current;

  if (mode === 'single') {
    if (current !== value) return value;

    return disallowEmptySelection ? current : undefined;
  }

  const values =
    typeof current === 'string' ? [current] : (current ?? EMPTY_VALUES);

  return values.includes(value)
    ? values.filter((selected) => selected !== value)
    : values.concat(value);
}
