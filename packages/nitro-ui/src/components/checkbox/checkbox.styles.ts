import { tv } from '../../helpers/external/utils';

// Mirrors src/components/checkbox/checkbox.styles.ts
const root = tv({
  base: 'checkbox__root',
  variants: {
    variant: {
      primary: 'checkbox__root--variant-primary',
      secondary: 'checkbox__root--variant-secondary',
    },
    isSelected: { true: '', false: '' },
    // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
    isDisabled: { true: 'element-disabled', false: '' },
    isInvalid: { true: 'checkbox__root--is-invalid', false: '' },
  },
  compoundVariants: [
    { isSelected: false, isInvalid: true, className: 'checkbox__root--is-selected-false--is-invalid' },
  ],
  defaultVariants: { variant: 'primary', isSelected: false, isDisabled: false, isInvalid: false },
});

/**
 * The indicator's opacity, corner radius, translation and scale are animated on the native
 * view, so classes for those have no effect. Use the indicator's `animation` prop instead.
 */
const indicator = tv({
  base: 'checkbox__indicator',
  variants: {
    isInvalid: {
      true: 'checkbox__indicator--is-invalid',
      false: 'checkbox__indicator--is-invalid-false',
    },
  },
  defaultVariants: { isInvalid: false },
});

export const checkboxClassNames = { root, indicator };
