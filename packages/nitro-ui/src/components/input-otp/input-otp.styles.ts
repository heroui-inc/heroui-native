import { tv } from '../../helpers/external/utils';

// Mirrors src/components/input-otp/input-otp.styles.ts. The BEM classes come from heroui-native's
// input-otp.css. Uniwind's NitroUI bridge drops `outline` and `box-shadow`, so the active and
// invalid rings are drawn as a 2px border (invalid wins, as in the CSS cascade) and the field
// shadow is set natively by the slot.
const root = tv({
  base: 'input-otp__root',
});

const group = tv({
  base: 'input-otp__group',
});

const slot = tv({
  base: 'input-otp__slot',
  variants: {
    variant: {
      primary: 'input-otp__slot--variant-primary',
      secondary: 'input-otp__slot--variant-secondary',
    },
    isActive: {
      true: 'input-otp__slot--is-active border-2 border-accent',
    },
    isInvalid: {
      true: 'input-otp__slot--is-invalid border-2 border-danger',
    },
    isDisabled: {
      true: 'input-otp__slot--is-disabled',
    },
  },
  defaultVariants: {
    variant: 'primary',
    isActive: false,
    isInvalid: false,
    isDisabled: false,
  },
});

/** Absolute-fill container behind the slot content, for custom backgrounds. */
const slotBackground = tv({
  base: 'input-otp__slot-background',
});

const slotPlaceholder = tv({
  base: 'input-otp__slot-placeholder',
});

const slotValue = tv({
  base: 'input-otp__slot-value',
});

const slotCaret = tv({
  base: 'input-otp__slot-caret',
});

const separator = tv({
  base: 'input-otp__separator',
});

export const inputOTPClassNames = {
  root,
  group,
  slot,
  slotBackground,
  slotPlaceholder,
  slotValue,
  slotCaret,
  separator,
};
