import { tv } from '../../helpers/external/utils';

// Mirrors src/components/spinner/spinner.styles.ts
const root = tv({
  base: 'spinner__root',
  variants: {
    size: {
      sm: 'spinner__root--size-sm',
      md: 'spinner__root--size-md',
      lg: 'spinner__root--size-lg',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

/**
 * The indicator's rotation is set every frame while it spins, so a `rotate` class has no effect.
 * Set `isAnimatedStyleActive={false}` on `Spinner.Indicator` to rotate it yourself.
 */
const indicator = tv({
  base: 'spinner__indicator',
});

export const spinnerClassNames = { root, indicator };
