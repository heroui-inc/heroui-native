import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  slots: {
    container: 'accordion__root-container',
    separator: 'accordion__root-separator',
  },
  variants: {
    variant: {
      default: {
        container: '',
        separator: '',
      },
      surface: {
        container: 'accordion__root-container--variant-surface',
        separator: 'accordion__root-separator--variant-surface',
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/**
 * Background style definition — absolute-fill container behind the surface
 * variant's root container, hosting theme-specific layers (e.g. glass blur)
 * or custom content (gradients, images).
 */
const background = tv({
  base: 'accordion__root-background',
});

const item = tv({
  base: 'accordion__item',
});

const trigger = tv({
  base: 'accordion__trigger',
  variants: {
    variant: {
      default: '',
      surface: 'accordion__trigger--variant-surface',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/**
 * Indicator. With the default chevron it turns over when the item expands
 * (`accordion.css`, on `data-expanded`); override it with a class, e.g.
 * `data-[expanded=true]:rotate-90`. Custom children do not rotate.
 */
const indicator = tv({
  base: 'accordion__indicator',
  variants: {
    hasChevron: {
      true: 'accordion__indicator--chevron',
      false: '',
    },
  },
  defaultVariants: {
    hasChevron: false,
  },
});

/** The default chevron's color: an `accent-*` class becomes its `color` */
const indicatorIcon = tv({
  base: 'accent-foreground',
});

const content = tv({
  base: 'accordion__content',
  variants: {
    variant: {
      default: '',
      surface: 'accordion__content--variant-surface',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export const accordionClassNames = combineStyles({
  root,
  background,
  item,
  trigger,
  indicator,
  indicatorIcon,
  content,
});

export const accordionStyleSheet = StyleSheet.create({
  root: {
    borderCurve: 'continuous',
  },
});

export type RootSlots = keyof ReturnType<typeof root>;
