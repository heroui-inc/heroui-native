import { tv } from '../../helpers/external/utils';

// Mirrors src/components/button/button.styles.ts (the BEM classes come from the shared CSS).
const root = tv({
  base: 'button__root',
  variants: {
    variant: {
      primary: 'button__root--variant-primary',
      secondary: 'button__root--variant-secondary',
      tertiary: 'button__root--variant-tertiary',
      outline: 'button__root--variant-outline',
      ghost: 'button__root--variant-ghost',
      danger: 'button__root--variant-danger',
      'danger-soft': 'button__root--variant-danger-soft',
    },
    size: {
      sm: 'button__root--size-sm',
      md: 'button__root--size-md',
      lg: 'button__root--size-lg',
    },
    isIconOnly: { true: 'button__root--is-icon-only' },
    // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
    isDisabled: { true: 'element-disabled' },
  },
  defaultVariants: { variant: 'primary', size: 'md', isIconOnly: false, isDisabled: false },
});

const label = tv({
  base: 'button__label',
  variants: {
    variant: {
      primary: 'button__label--variant-primary',
      secondary: 'button__label--variant-secondary',
      tertiary: 'button__label--variant-tertiary',
      outline: 'button__label--variant-outline',
      ghost: 'button__label--variant-ghost',
      danger: 'button__label--variant-danger',
      'danger-soft': 'button__label--variant-danger-soft',
    },
    size: {
      sm: 'button__label--size-sm',
      md: 'button__label--size-md',
      lg: 'button__label--size-lg',
    },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export const buttonClassNames = { root, label };
