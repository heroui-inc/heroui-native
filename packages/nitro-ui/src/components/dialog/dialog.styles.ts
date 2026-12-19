import { tv } from '../../helpers/external/utils';

// Mirrors src/components/dialog/dialog.styles.ts
const portal = tv({ base: 'dialog__portal' });

const overlay = tv({
  base: 'dialog__overlay',
  variants: {
    variant: {
      default: '',
      blur: 'dialog__overlay--variant-blur',
    },
  },
  defaultVariants: { variant: 'default' },
});

const content = tv({ base: 'dialog__content' });

const label = tv({ base: 'dialog__label' });

const description = tv({ base: 'dialog__description' });

export const dialogClassNames = { portal, overlay, content, label, description };
