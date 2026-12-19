import { tv } from '../../helpers/external/utils';

// Mirrors src/components/radio-group/radio-group.styles.ts
const root = tv({
  base: 'radio-group__root',
});

const item = tv({
  base: 'radio-group__item',
});

export const radioGroupClassNames = { root, item };
