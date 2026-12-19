import { tv } from '../../helpers/external/utils';

// Mirrors src/components/toast/toast.styles.ts. The covers (`toast__cover`, `toast__cover-edge`)
// are native views in heroui-nitro-toast, colored from the root's background.
const root = tv({
  base: 'toast__root',
});

/** Absolute-fill container behind the toast surface, for custom backgrounds. */
const background = tv({
  base: 'toast__background',
});

const label = tv({
  base: 'toast__label',
  variants: {
    variant: {
      default: 'toast__label--variant-default',
      accent: 'toast__label--variant-accent',
      success: 'toast__label--variant-success',
      warning: 'toast__label--variant-warning',
      danger: 'toast__label--variant-danger',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const description = tv({
  base: 'toast__description',
});

const action = tv({
  base: '',
  variants: {
    variant: {
      default: '',
      accent: '',
      success: 'toast__action--variant-success',
      warning: 'toast__action--variant-warning',
      danger: '',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export const toastClassNames = { root, background, label, description, action };
