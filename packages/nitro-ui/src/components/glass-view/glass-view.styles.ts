import { tv } from '../../helpers/external/utils';

// Mirrors src/components/glass-view/glass-view.styles.ts: an absolute-fill layer. Parents supply
// the clipping (border radius + overflow) through `className`.
const root = tv({
  base: 'glass-view__root',
});

export const glassViewClassNames = { root };
