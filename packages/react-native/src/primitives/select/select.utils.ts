import type { SelectionMode, SelectOption, SelectValue } from './select.types';

/**
 * Formats an array of labels into a human-readable string with "and" before the last item.
 * - 0 labels: returns `undefined`
 * - 1 label: "Apple"
 * - 2 labels: "Apple and Banana"
 * - 3+ labels: "Apple, Banana and Cherry"
 */
function formatSelectedLabels(labels: string[]): string | undefined {
  if (labels.length === 0) return undefined;
  if (labels.length === 1) return labels[0];

  const allButLast = labels.slice(0, -1).join(', ');
  const last = labels[labels.length - 1] ?? '';

  return `${allButLast} and ${last}`;
}

function normalizeValue(value: SelectValue, mode: SelectionMode): SelectValue {
  if (mode === 'single') return Array.isArray(value) ? value[0] : value;

  return Array.isArray(value) ? value : value === undefined ? [] : [value];
}

function getKeys(value: SelectValue) {
  if (!Array.isArray(value)) return value?.value;

  return value.flatMap((option) =>
    option === undefined ? [] : [option.value]
  );
}

function sameOption(previous: SelectOption, next: SelectOption) {
  return (
    previous === next ||
    (previous?.value === next?.value && previous?.label === next?.label)
  );
}

function isSameValue(previous: SelectValue, next: SelectValue): boolean {
  if (previous === next) return true;

  if (Array.isArray(previous)) {
    return (
      Array.isArray(next) &&
      previous.length === next.length &&
      previous.every((option, index) => sameOption(option, next[index]))
    );
  }

  return !Array.isArray(next) && sameOption(previous, next);
}

function getNextValue(
  current: SelectValue,
  option: NonNullable<SelectOption>,
  mode: SelectionMode
): SelectValue {
  if (mode === 'single') return option;

  const options = Array.isArray(current) ? current : [];
  return options.some((entry) => entry?.value === option.value)
    ? options.filter((entry) => entry?.value !== option.value)
    : [...options, option];
}

export {
  formatSelectedLabels,
  getKeys,
  getNextValue,
  isSameValue,
  normalizeValue,
};
