import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const prefix = tv({
  base: 'input-group__prefix',
});

const suffix = tv({
  base: 'input-group__suffix',
});

export const inputGroupClassNames = combineStyles({
  prefix,
  suffix,
});
