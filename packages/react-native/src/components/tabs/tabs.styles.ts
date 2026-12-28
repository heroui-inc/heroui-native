import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'tabs__root',
});

const list = tv({
  base: 'tabs__list',
  variants: {
    variant: {
      primary: 'tabs__list--variant-primary',
      secondary: 'tabs__list--variant-secondary',
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
});

/**
 * List background style definition — generic absolute-fill container behind
 * the primary variant's list surface, hosting theme-specific layers (e.g. a
 * glass blur layer).
 */
const listBackground = tv({
  base: 'tabs__list-background',
});

const scrollView = tv({
  base: 'tabs__scroll-view',
  variants: {
    variant: {
      primary: 'tabs__scroll-view--variant-primary',
      secondary: '',
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
});

const scrollViewContentContainer = tv({
  base: 'tabs__scroll-view-content-container',
  variants: {
    variant: {
      primary: 'tabs__scroll-view-content-container--variant-primary',
      secondary: '',
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
});

/**
 * Trigger and label. Their states are data attributes (`data-selected`,
 * `data-pressed`, `data-disabled`); `tabs.css` gives the disabled trigger and
 * the selected label their looks.
 */
const trigger = tv({
  base: 'tabs__trigger',
});

const label = tv({
  base: 'tabs__label',
});

/**
 * Tabs indicator. Its size and offset come from the selected tab's
 * measurement (owned by the component, so they win over size classes) and
 * transition to each new tab; color, radius and the rest are classes.
 *
 * @note `shadow-sm shadow-surface/25` stays as Tailwind utilities because the
 * shadow-size + shadow-color-opacity combination has no direct CSS-class
 * equivalent in the uniwind CSS parser.
 */
const indicator = tv({
  base: 'tabs__indicator',
  variants: {
    variant: {
      primary: 'tabs__indicator--variant-primary shadow-sm shadow-surface/25',
      secondary: 'tabs__indicator--variant-secondary',
    },
    isScrollView: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: 'primary',
      isScrollView: true,
      className: 'tabs__indicator--variant-primary--is-scroll-view',
    },
  ],
  defaultVariants: {
    variant: 'primary',
    isScrollView: false,
  },
});

/**
 * Tabs separator. It carries `data-visible`; `tabs.css` hides it
 * (`opacity: 0`) while the selection is on either side of it, and a
 * `data-[visible=false]:*` class restyles that look.
 */
const separator = tv({
  base: 'tabs__separator',
});

const content = tv({
  base: '',
});

export const tabsClassNames = combineStyles({
  root,
  list,
  listBackground,
  scrollView,
  scrollViewContentContainer,
  trigger,
  label,
  indicator,
  separator,
  content,
});

export const tabsStyleSheet = StyleSheet.create({
  pagerRoot: { flexGrow: 1, flexShrink: 1 },
  pager: { flex: 1 },
  page: { width: '100%', height: '100%' },
  listRoot: {
    borderCurve: 'continuous',
  },
  triggerRoot: {
    borderCurve: 'continuous',
  },
});
