import type { AccordionValue } from './accordion.types';

export function toStringArray(value?: string | string[]) {
  return Array.isArray(value) ? value : value ? [value] : [];
}

export function isItemSelected(
  rootValue: string | string[] | undefined,
  value: string
) {
  return Array.isArray(rootValue)
    ? rootValue.includes(value)
    : rootValue === value;
}

/**
 * The item values a root value expands: the array in multiple mode, the
 * single value otherwise (an empty string is a valid item value).
 */
function expandedKeys(value: AccordionValue): readonly string[] {
  if (Array.isArray(value)) {
    return value;
  }
  return value === undefined ? [] : [value];
}

/**
 * Items whose expanded state may differ between two root values: every
 * item expanded before or after. Feeds `keyedComputed`, so a toggle
 * recomputes (and re-renders) only these items, not every item.
 */
export function changedItems(
  previous: AccordionValue,
  next: AccordionValue
): readonly string[] {
  return expandedKeys(previous).concat(expandedKeys(next));
}

/**
 * The root value after pressing the trigger of `itemValue`, or `current`
 * itself when the press changes nothing (so no change is reported).
 */
export function getNextValue(
  current: AccordionValue,
  itemValue: string,
  selectionMode: 'single' | 'multiple',
  isCollapsible: boolean
): AccordionValue {
  if (selectionMode === 'single') {
    if (current === itemValue) {
      return isCollapsible ? undefined : current;
    }
    return itemValue;
  }

  const values = toStringArray(current);
  if (values.includes(itemValue)) {
    return isCollapsible
      ? values.filter((value) => value !== itemValue)
      : current;
  }
  return values.concat(itemValue);
}

/**
 * The public shape of a root value: an empty array instead of `undefined`
 * in multiple mode.
 */
export function normalizeValue(
  value: AccordionValue,
  selectionMode: 'single' | 'multiple'
): AccordionValue {
  if (value === undefined && selectionMode === 'multiple') {
    return EMPTY_VALUES;
  }
  return value;
}

/** Shared so an empty multiple accordion keeps one identity across reads. */
const EMPTY_VALUES: string[] = [];
