import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Skeleton root. The pulse fades its opacity from half the class value to
 * all of it; the shimmer runs on a layer inside it.
 */
const root = tv({
  base: 'skeleton__root',
});

/** The shimmer's highlight: its `bg-*` color is read and drawn as the gradient */
const highlight = tv({
  base: 'skeleton__highlight',
});

/** One line of Skeleton.Text, with its bar in the middle */
const textLine = tv({
  base: 'skeleton__text-line',
});

/** The bar drawn in a line */
const textBar = tv({
  base: 'skeleton__text-bar',
  variants: {
    isLast: {
      true: 'skeleton__text-bar--last',
      false: '',
    },
  },
  defaultVariants: {
    isLast: false,
  },
});

export const skeletonClassNames = combineStyles({
  root,
  highlight,
  textLine,
  textBar,
});

export const skeletonStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
  },
  strut: {
    opacity: 0,
  },
  /**
   * `keepMounted` content while it loads. It has the placeholder's size, so
   * images load at the size they will have; being invisible, it can sit
   * anywhere, so it stays out of the layout at the parent's start.
   */
  hiddenContent: {
    position: 'absolute',
    top: 0,
    start: 0,
    opacity: 0,
  },
});
