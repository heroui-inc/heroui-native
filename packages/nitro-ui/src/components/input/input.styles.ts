import { tv } from '../../helpers/external/utils';

// Mirrors src/components/input/input.styles.ts. These classes go on the field container around
// NitroUI's TextInput, which also draws the field shadow (a container-view style). heroui-native's
// platform/state utilities (`ios:outline`, `android:border-[1.5px]`, `focus:`, `disabled:`) become
// the `isFocused` and `isDisabled` variants: a 1.5px ring, accent while focused, danger when invalid.
const input = tv({
  base: 'input__input justify-center border-[1.5px] border-transparent',
  variants: {
    variant: {
      primary: 'input__input--variant-primary',
      secondary: 'input__input--variant-secondary',
    },
    isFocused: {
      true: 'border-accent',
      false: '',
    },
    isInvalid: {
      true: 'border-danger',
      false: '',
    },
    isDisabled: {
      true: 'opacity-disabled',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'primary',
    isFocused: false,
    isInvalid: false,
    isDisabled: false,
  },
});

const placeholderTextColor = tv({
  base: 'accent-field-placeholder',
});

const inputSelectionColor = tv({
  base: 'accent-accent',
  variants: {
    isInvalid: {
      true: 'accent-danger',
    },
  },
});

export const inputClassNames = { input, placeholderTextColor, inputSelectionColor };
