import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'description__root',
  variants: {
    isInsideField: {
      true: 'description__root--is-inside-field',
    },
  },
});

export const descriptionClassNames = combineStyles({
  root,
});
