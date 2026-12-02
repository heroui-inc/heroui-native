import type { ViewProps } from '../../helpers/internal/types';
import { tv } from '../../helpers/external/utils';

// Mirrors src/components/surface/surface.styles.ts
const root = tv({
  base: 'surface__root',
  variants: {
    variant: {
      default: 'surface__root--variant-default',
      secondary: 'surface__root--variant-secondary',
      tertiary: 'surface__root--variant-tertiary',
      transparent: 'surface__root--variant-transparent',
    },
  },
  defaultVariants: { variant: 'default' },
});

export const surfaceClassNames = { root };

/** Uniwind's NitroUI bridge drops `box-shadow`, so `--surface-shadow` (light only) is applied natively. */
export const LIGHT_SURFACE_SHADOW: NonNullable<NonNullable<ViewProps['style']>['boxShadow']> = [
  { offsetX: 0, offsetY: 2, blurRadius: 4, color: 'rgba(0, 0, 0, 0.04)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(0, 0, 0, 0.06)' },
  { offsetX: 0, offsetY: 0, blurRadius: 1, color: 'rgba(0, 0, 0, 0.06)' },
];
