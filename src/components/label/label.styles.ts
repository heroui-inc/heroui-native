import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'label__root',
  variants: {
    isInsideField: {
      true: 'label__root--is-inside-field',
    },
    isInsideControlField: {
      true: 'label__root--is-inside-control-field',
    },
  },
});

const label = tv({
  slots: {
    text: 'label__text',
    asterisk: 'label__asterisk',
  },
});

export const labelClassNames = combineStyles({
  root,
  label,
});

export type LabelSlots = keyof ReturnType<typeof label>;
