import type { Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { BackgroundBlur } from 'heroui-nitro-sheet';
import type { ViewProps } from '../../helpers/internal/types';

/**
 * Props for the GlassView component
 */
export type GlassViewProps = ViewProps & {
  ref?: Ref<ViewRef>;
  /**
   * Blur intensity (0-100), like expo-blur's `intensity`. iOS only; the Android fallback layer
   * ignores it.
   * @default 25
   */
  intensity?: number;
  /**
   * Blur style. iOS only; the Android fallback layer ignores it.
   * @default derived from the active color scheme ('light' | 'dark')
   */
  tint?: BackgroundBlur;
  /**
   * Theme color token (a `--color-*` name without the prefix, e.g. `overlay`, `surface`) flattened
   * over `--background` and painted as an opaque background where there is no blur (Android).
   * iOS ignores it.
   * @default 'overlay'
   */
  fallbackColor?: string;
  /**
   * Skips the iOS blur and paints the opaque `fallbackColor` on every platform. Useful where
   * translucency is undesirable, e.g. stacked toasts.
   * @default false
   */
  forceFallbackColor?: boolean;
};
