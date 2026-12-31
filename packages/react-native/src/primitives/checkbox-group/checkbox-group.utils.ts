import type { CheckboxGroupValue } from './checkbox-group.types';

export const EMPTY_VALUE: CheckboxGroupValue = [];

export function isSameValue(
  first: CheckboxGroupValue | undefined,
  second: CheckboxGroupValue | undefined
) {
  return (
    first === second ||
    (first !== undefined &&
      second !== undefined &&
      first.length === second.length &&
      first.every((value, index) => value === second[index]))
  );
}

/** Adds the option at the end, or removes it */
export function toggleValue(
  current: CheckboxGroupValue,
  value: string
): CheckboxGroupValue {
  return current.includes(value)
    ? current.filter((selected) => selected !== value)
    : current.concat(value);
}
