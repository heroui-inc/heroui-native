import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Expanding container. It carries `data-open`: its open margins, padding,
 * outline and shadow are `data-open` rules (`sub-menu.css`).
 */
const root = tv({
  base: 'sub-menu__root',
});

/**
 * Background style definition — absolute-fill container behind the open
 * sub-menu surface, hosting theme-specific layers (e.g. glass blur) or
 * custom content (gradients, images).
 */
const background = tv({
  base: 'sub-menu__background',
});

/**
 * Trigger styled as a menu item row. It carries `data-open`, `data-pressed`
 * and `data-disabled`; the disabled look is a `data-disabled` rule.
 */
const trigger = tv({
  base: 'sub-menu__trigger',
  variants: {
    isOtherSubMenuOpen: {
      true: 'sub-menu__trigger--is-other-sub-menu-open',
    },
  },
});

/**
 * Trigger indicator. The default chevron turns on `data-open`
 * (`sub-menu.css`); a class on `data-open` replaces the turn.
 */
const triggerIndicator = tv({
  base: 'sub-menu__trigger-indicator',
  variants: {
    /** The default chevron turns on `data-open`; custom children don't */
    hasChevron: {
      true: 'sub-menu__trigger-indicator--chevron',
    },
  },
});

/** The default chevron's color: an `accent-*` class becomes its `color` */
const triggerIndicatorIcon = tv({
  base: 'accent-muted',
});

/** SubMenu content positioned absolutely below the trigger. */
const content = tv({
  base: 'sub-menu__content',
});

export const subMenuClassNames = combineStyles({
  root,
  background,
  trigger,
  triggerIndicator,
  triggerIndicatorIcon,
  content,
});

export const subMenuStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
