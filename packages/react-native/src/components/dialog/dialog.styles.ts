import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const portal = tv({
  base: 'dialog__portal',
});

/**
 * Overlay: visual only. Its strength is its color (`bg-black/40`). Its fade
 * as the dialog opens and closes, and its fade with the swipe, run on views
 * around the overlay, so `opacity-*` classes and `style` here still apply.
 * `animation={false}` removes the fade in and out; the fade with the swipe
 * stays.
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
 * Content. It carries `data-open`: its hidden and open looks are
 * `data-open` rules (`dialog.css`) and it transitions between them. The
 * swipe moves a view around it, so every class here applies.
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
