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

export const skeletonClassNames = combineStyles({
  root,
});

export const skeletonStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
