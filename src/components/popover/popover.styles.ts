import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const portal = tv({
  base: 'popover__portal',
  variants: {
    /** The dialog presentation centers its content */
    isDialog: {
      true: 'popover__portal--dialog',
    },
  },
});

/**
 * Overlay. Its strength is its color (`bg-black/40`). In the dialog and
 * bottom-sheet presentations its opacity follows the content and the swipe
 * on a view around the overlay, so `opacity-*` classes and `style` here
 * still apply; `animation={false}` keeps it fully shown while open.
 */
/**
 * Trigger. It carries `data-open`: by default it scales down while the
 * popover is open (`popover.css`). With `render`, the class goes to the
 * rendered element, which keeps its own resting transform.
 */
const trigger = tv({
  base: 'popover__trigger',
  variants: {
    /** Rendered by the trigger itself, not through `render` */
    isStandalone: {
      true: 'popover__trigger--standalone',
    },
  },
});

/**
 * Overlay: visual only. The fade runs on a view around it, so `opacity-*`
 * classes here still apply.
 */
const overlay = tv({
  base: 'popover__overlay',
});

/**
 * Content card. It carries `data-open` (its hidden and open looks, in
 * `popover.css`), and in the popover presentation `data-side`, `data-align`
 * and `data-nested-open`. It grows from its trigger: the component sets the
 * transform origin. Classes here apply.
 */
const content = tv({
  base: 'popover__content',
});

/**
 * @note In the bottom-sheet presentation Popover.Content uses `bottomSheetClassNames`
 * from `../bottom-sheet/bottom-sheet.styles` instead of `popoverClassNames.content`.
 * See `popover.tsx` PopoverContentBottomSheet component for usage.
 */

/**
 * Content background style definition — absolute-fill container behind the
 * popover content, hosting theme-specific layers (e.g. glass blur) or
 * custom content (gradients, images).
 */
const contentBackground = tv({
  base: 'popover__content-background',
});

const close = tv({
  base: '',
});

const label = tv({
  base: 'popover__label',
});

const description = tv({
  base: 'popover__description',
});

const arrow = tv({
  base: 'popover__arrow',
});

/** The arrow's fill: an `accent-*` class becomes its color (the content's background) */
const arrowFill = tv({
  base: 'accent-overlay',
});

/**
 * The arrow's stroke: an `accent-*` class becomes its color. There is none
 * by default, like the content, which has no border; a content with a
 * border gives the arrow its border color.
 */
const arrowStroke = tv({
  base: '',
});

export const popoverClassNames = combineStyles({
  trigger,
  portal,
  overlay,
  content,
  contentBackground,
  close,
  label,
  description,
  arrow,
  arrowFill,
  arrowStroke,
});

export const popoverStyleSheet = StyleSheet.create({
  contentContainer: {
    borderCurve: 'continuous',
  },
});
