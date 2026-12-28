let displayScale = 1;

/**
 * Sets the screen's pixel scale (`window.screen.displayScale`), so thin separators are one
 * physical pixel, like React Native's `StyleSheet.hairlineWidth`. Uniwind's NitroUI bridge
 * resolves `hairlineWidth()` to 1pt, which is 3 pixels on a 3x screen. Call it once at startup.
 */
export function setDisplayScale(scale: number) {
  if (scale > 0) displayScale = scale;
}

/** One physical pixel, in points. */
export function hairlineWidth() {
  return 1 / displayScale;
}
