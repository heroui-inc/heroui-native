import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'close-button__root',
});

/** The default icon's color: an `accent-*` class becomes its `color` */
const icon = tv({
  base: 'accent-muted',
});

const closeButtonClassNames = combineStyles({
  root,
  icon,
});

export { closeButtonClassNames };
export default closeButtonClassNames;
