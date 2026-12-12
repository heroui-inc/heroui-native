import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Skeleton root. The loops don't touch its own properties: the pulse runs on
 * a view around it and the shimmer on a layer inside it.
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
