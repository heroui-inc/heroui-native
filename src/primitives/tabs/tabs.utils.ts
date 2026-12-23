/** The id shared by a trigger and its panel (`aria-labelledby`). */
export function getTabNativeID(rootNativeID: string, value: string): string {
  return `${rootNativeID}-tab-${value}`;
}
