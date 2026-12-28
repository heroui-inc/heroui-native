import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/** The layer the card renders in, above the menu */
const portal = tv({
  base: 'sub-menu__portal',
});

/**
 * Background style definition: absolute-fill container behind the card,
 * hosting theme-specific layers (e.g. glass blur) or custom content
 * (gradients, images).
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

/**
 * The card that opens over the menu. It carries `data-open` (its hidden
 * and open looks), `data-side`, `data-align` and `data-nested-open`:
 * behind a deeper card it steps back like the menu does.
 */
const content = tv({
  base: 'sub-menu__content',
});

/** The card's first row: the trigger row again, which goes back */
const header = tv({
  base: 'sub-menu__trigger sub-menu__header',
});

/**
 * The card's rows below its first row. They fade in once, as the card
 * opens (`data-open`), on the card's solid surface.
 */
const rows = tv({
  base: 'sub-menu__rows',
});

export const subMenuClassNames = combineStyles({
  portal,
  background,
  trigger,
  triggerIndicator,
  triggerIndicatorIcon,
  content,
  header,
  rows,
});

export const subMenuStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
