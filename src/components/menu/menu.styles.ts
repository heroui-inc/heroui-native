import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Trigger. It carries `data-open`: by default it scales down while the
 * menu is open (`menu.css`). With `render`, the class goes to the rendered
 * element, which keeps its own resting transform.
 */
const trigger = tv({
  base: 'menu__trigger',
  variants: {
    /** Rendered by the trigger itself, not through `render` */
    isStandalone: {
      true: 'menu__trigger--standalone',
    },
  },
});

const portal = tv({
  base: 'menu__portal',
  variants: {
    /** The dialog presentation centers its content */
    isDialog: {
      true: 'menu__portal--dialog',
    },
  },
});

/**
 * Overlay: visual only. Its strength is its color (`bg-black/40`); the
 * fade runs on a view around it, so `opacity-*` classes here still apply.
 */
const overlay = tv({
  base: 'menu__overlay',
});

/**
 * Content card. It carries `data-open` (its hidden and open looks, in
 * `menu.css`), `data-side`, `data-align` and `data-nested-open`: behind an
 * open sub-menu card it scales down and dims. It grows from its trigger:
 * the component sets the transform origin. Classes here apply.
 */
const content = tv({
  base: 'menu__content',
});

/**
 * Content background style definition — absolute-fill container behind the
 * menu content, hosting theme-specific layers (e.g. glass blur) or custom
 * content (gradients, images).
 */
const contentBackground = tv({
  base: 'menu__content-background',
});

const contentBottomSheet = tv({
  base: 'menu__content-bottom-sheet',
});

/**
 * @note When Menu.Content uses `presentation="bottom-sheet"`, it uses `bottomSheetClassNames`
 * from `../bottom-sheet/bottom-sheet.styles` instead of `menuClassNames.content`.
 */

const close = tv({
  base: '',
});

const label = tv({
  base: 'menu__label',
});

const group = tv({
  base: '',
});

/**
 * Menu item. It carries `data-pressed`, `data-selected` and
 * `data-disabled`: the pressed background, press scale and disabled look
 * are CSS rules on them.
 */
const item = tv({
  base: 'menu__item',
  variants: {
    variant: {
      default: '',
      danger: 'menu__item--variant-danger',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const itemTitle = tv({
  base: 'menu__item-title',
  variants: {
    variant: {
      default: 'menu__item-title--variant-default',
      danger: 'menu__item-title--variant-danger',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const itemDescription = tv({
  base: 'menu__item-description',
});

const itemIndicator = tv({
  base: 'menu__item-indicator',
});

/**
 * The item indicator's default icon (check or dot) color: an `accent-*`
 * class becomes its `color`
 */
const itemIndicatorIcon = tv({
  base: 'accent-muted',
});

export const menuClassNames = combineStyles({
  trigger,
  portal,
  overlay,
  content,
  contentBackground,
  contentBottomSheet,
  close,
  label,
  group,
  item,
  itemTitle,
  itemDescription,
  itemIndicator,
  itemIndicatorIcon,
});

export const menuStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
