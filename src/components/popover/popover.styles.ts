import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const portal = tv({
  base: 'popover__portal',
});

/**
 * Overlay. Its strength is its color (`bg-black/40`). In the dialog and
 * bottom-sheet presentations its opacity follows the content and the swipe
 * on a view around the overlay, so `opacity-*` classes and `style` here
 * still apply; `animation={false}` keeps it fully shown while open.
 */
const overlay = tv({
  base: 'popover__overlay',
});

/**
 * Content in the popover presentation. It appears once it has been
 * measured and placed: `data-ready` switches its opacity and scale
 * (`popover.css`), and its slide toward the trigger is the component's own
 * transform, before the className transform. Classes here apply.
 */
const content = tv({
  base: 'popover__content',
});

/**
 * @note When Popover.Content uses `presentation="bottom-sheet"`, it uses `bottomSheetClassNames`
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

/** The arrow's stroke: an `accent-*` class becomes its color (the border color) */
const arrowStroke = tv({
  base: 'accent-border',
});

export const popoverClassNames = combineStyles({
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
  contentContainer: {
    borderCurve: 'continuous',
  },
});
