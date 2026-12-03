import { tv } from '../../helpers/external/utils';

// Mirrors src/components/input-group/input-group.styles.ts. heroui's classes anchor the affixes
// with logical insets (`inset-inline-start/end`), which NitroUI doesn't apply yet, so the
// physical `left-0` / `right-0` are added.
const prefix = tv({
  base: 'input-group__prefix left-0',
  variants: {
    isDisabled: {
      true: 'input-group__prefix--is-disabled',
    },
  },
  defaultVariants: {
    isDisabled: false,
  },
});

const suffix = tv({
  base: 'input-group__suffix right-0',
  variants: {
    isDisabled: {
      true: 'input-group__suffix--is-disabled',
    },
  },
  defaultVariants: {
    isDisabled: false,
  },
});

export const inputGroupClassNames = { prefix, suffix };
