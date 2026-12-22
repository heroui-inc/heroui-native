import { tv } from '../../helpers/external/utils';

// Mirrors src/components/accordion/accordion.styles.ts. The surface shadow is applied natively.
const root = tv({
  slots: {
    container: 'accordion__root-container',
    separator: 'accordion__root-separator',
  },
  variants: {
    variant: {
      default: { container: '', separator: '' },
      surface: {
        container: 'accordion__root-container--variant-surface',
        separator: 'accordion__root-separator--variant-surface',
      },
    },
  },
  defaultVariants: { variant: 'default' },
});

const item = tv({ base: 'accordion__item' });

const trigger = tv({
  base: 'accordion__trigger',
  variants: {
    variant: { default: '', surface: 'accordion__trigger--variant-surface' },
    isDisabled: { true: 'element-disabled', false: '' },
  },
  defaultVariants: { variant: 'default', isDisabled: false },
});

/** The rotation is animated natively; use the `animation` prop instead of a transform class. */
const indicator = tv({ base: 'accordion__indicator' });

const content = tv({
  base: 'accordion__content',
  variants: {
    variant: { default: '', surface: 'accordion__content--variant-surface' },
  },
  defaultVariants: { variant: 'default' },
});

export const accordionClassNames = { root, item, trigger, indicator, content };
