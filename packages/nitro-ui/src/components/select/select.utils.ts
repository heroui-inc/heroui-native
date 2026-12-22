import type { SelectOption } from './select.types';

/** "Apple", "Apple and Banana", "Apple, Banana and Cherry"; undefined for none. */
export function formatSelectedLabels(labels: string[]): string | undefined {
  if (labels.length === 0) return undefined;
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

/** The selection as a list, in either mode. */
export function toOptions(value: SelectOption | SelectOption[]): SelectOption[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
