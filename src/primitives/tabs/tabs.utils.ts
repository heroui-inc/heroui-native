import type { TabsValue } from './tabs.types';

/**
 * The selected key of a root value: the value itself. `keyedSelector` keys
 * every trigger and panel by its own value, so a change wakes only the
 * previous and the next tab.
 */
export function getSelectedKey(value: TabsValue): TabsValue {
  return value;
}

/** The id shared by a trigger and its panel (`aria-labelledby`). */
export function getTabNativeID(rootNativeID: string, value: string): string {
  return `${rootNativeID}-tab-${value}`;
}
