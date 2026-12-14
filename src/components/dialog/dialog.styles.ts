import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const portal = tv({
  base: 'dialog__portal',
});

/**
 * Overlay. Its strength is its color (`bg-black/40`). In the dialog and
 * bottom-sheet presentations its opacity follows the content and the swipe
 * on a view around the overlay, so `opacity-*` classes and `style` here
 * still apply; `animation={false}` keeps it fully shown while open.
 */
const overlay = tv({
  base: 'dialog__overlay',
  variants: {
    variant: {
      default: '',
      blur: 'dialog__overlay--variant-blur',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/**
 * Content. It scales and fades in and out as it mounts and unmounts, and
 * the swipe moves it; both run on views around it, so every class here
 * applies.
 */
const content = tv({
  base: 'dialog__content',
});

/**
 * Content background style definition — absolute-fill container behind the
 * dialog content, hosting theme-specific layers (e.g. glass blur) or
 * custom content (gradients, images).
 */
const contentBackground = tv({
  base: 'dialog__content-background',
});

const label = tv({
  base: 'dialog__label',
});

const description = tv({
  base: 'dialog__description',
});

export const dialogClassNames = combineStyles({
  portal,
  overlay,
  content,
  contentBackground,
  label,
  description,
});

export const dialogStyleSheet = StyleSheet.create({
  contentContainer: {
    borderCurve: 'continuous',
  },
});
