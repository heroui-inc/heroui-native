import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'checkbox-group__root',
});

const item = tv({
  base: 'checkbox-group__item',
});

export const checkboxGroupClassNames = combineStyles({
  root,
  item,
});
