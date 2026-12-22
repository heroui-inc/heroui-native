import { tv } from '../../helpers/external/utils';

// Mirrors src/components/tabs/tabs.styles.ts. The bridge drops per-side borders
// (`border-bottom-width`), so the secondary list and indicator use their own classes here:
// the list loses its bottom border, and the indicator is a 2 pt accent bar instead of a border.
const root = tv({ base: 'tabs__root' });

const list = tv({
  base: 'tabs__list',
  variants: {
    variant: {
      primary: 'tabs__list--variant-primary',
      secondary: 'p-0',
    },
  },
  defaultVariants: { variant: 'primary' },
});

const scrollView = tv({
  base: 'tabs__scroll-view',
  variants: {
    variant: { primary: 'tabs__scroll-view--variant-primary', secondary: '' },
  },
  defaultVariants: { variant: 'primary' },
});

const scrollViewContentContainer = tv({
  base: 'tabs__scroll-view-content-container flex-row items-center',
  variants: {
    variant: { primary: 'tabs__scroll-view-content-container--variant-primary', secondary: '' },
  },
  defaultVariants: { variant: 'primary' },
});

const trigger = tv({
  base: 'tabs__trigger',
  variants: {
    isDisabled: { true: 'element-disabled', false: '' },
  },
  defaultVariants: { isDisabled: false },
});

const label = tv({
  base: 'tabs__label',
  variants: {
    isSelected: { true: 'tabs__label--is-selected', false: 'tabs__label--is-selected-false' },
  },
});

/**
 * The indicator's position and size follow the selected trigger natively, so `left`, `top`,
 * `width`, `height` and transforms set here have no effect. Use the `animation` prop instead.
 */
const indicator = tv({
  base: 'tabs__indicator',
  variants: {
    variant: {
      primary: 'tabs__indicator--variant-primary',
      secondary: 'bg-accent',
    },
  },
  defaultVariants: { variant: 'primary' },
});

/** The separator's opacity is animated natively. */
const separator = tv({ base: 'tabs__separator' });

const content = tv({ base: '' });

export const tabsClassNames = {
  root,
  list,
  scrollView,
  scrollViewContentContainer,
  trigger,
  label,
  indicator,
  separator,
  content,
};
