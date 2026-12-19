import { tv } from '../../helpers/external/utils';

// Mirrors src/components/skeleton/skeleton.styles.ts. The `skeleton__root` class (muted
// background, `overflow: hidden` to clip the shimmer) comes from the shared skeleton.css.
const root = tv({
  base: 'skeleton__root',
});

export const skeletonClassNames = { root };
