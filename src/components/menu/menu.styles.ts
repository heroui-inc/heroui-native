import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const portal = tv({
  base: 'menu__portal',
});

/**
 * Overlay. Its strength is its color (`bg-black/40`). In the dialog and
 * bottom-sheet presentations its opacity follows the content and the swipe
 * on a view around the overlay, so `opacity-*` classes and `style` here
 * still apply; `animation={false}` keeps it fully shown while open.
 */
const overlay = tv({
  base: 'menu__overlay',
});

/**
 * Content in the popover presentation. It appears once it has been
 * measured and placed: `data-ready` switches its opacity and scale
 * (`menu.css`), and its slide toward the trigger is the component's own
 * transform, before the className transform. Behind an open sub-menu
 * (`data-sub-menu-open`) it scales down and drops its shadow. Classes here
 * apply.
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
    hasPressScale: {
      true: 'menu__item--press-scale',
    },
    isOutsideSubMenuOnOpen: {
      true: 'menu__item--is-outside-sub-menu-on-open',
    },
  },
  defaultVariants: {
    variant: 'default',
    hasPressScale: true,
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
  contentWrapper: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    // Pivot custom scale/rotate Keyframes at the top edge, where the wrapper's
    // centre was before it filled the portal.
    transformOrigin: 'top',
  },
  borderCurve: {
    borderCurve: 'continuous',
  },
});
