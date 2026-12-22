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
