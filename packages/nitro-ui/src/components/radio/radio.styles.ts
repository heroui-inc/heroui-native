import { tv } from '../../helpers/external/utils';

// Mirrors src/components/radio/radio.styles.ts
const root = tv({
  base: 'radio__root',
});

/** The radio circle */
const indicator = tv({
  base: 'radio__indicator',
  variants: {
    variant: {
      primary: 'radio__indicator--variant-primary',
      secondary: 'radio__indicator--variant-secondary',
    },
    isSelected: {
      true: 'radio__indicator--is-selected',
      false: '',
    },
    isInvalid: {
      true: 'radio__indicator--is-invalid',
      false: '',
    },
  },
  compoundVariants: [{ isInvalid: true, isSelected: true, className: 'radio__indicator--is-invalid--is-selected' }],
  defaultVariants: { variant: 'primary', isSelected: false, isInvalid: false },
});

/** Absolute-fill container behind the indicator content */
const indicatorBackground = tv({
  base: 'radio__indicator-background',
});

/**
 * The inner circle. Its scale is animated on the native view (unselected 1.5, selected 1), so
 * scale classes have no effect: use the thumb's `animation` prop, or `isAnimatedStyleActive={false}`.
 */
const indicatorThumb = tv({
  base: 'radio__indicator-thumb',
  variants: {
    isSelected: {
      true: 'radio__indicator-thumb--is-selected',
      false: 'radio__indicator-thumb--is-selected-false',
    },
  },
});

export const radioClassNames = { root, indicator, indicatorBackground, indicatorThumb };
