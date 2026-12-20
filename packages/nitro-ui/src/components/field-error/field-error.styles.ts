import { tv } from '../../helpers/external/utils';

// Mirrors src/components/field-error/field-error.styles.ts
const root = tv({
  slots: {
    container: '',
    text: 'field-error__text',
  },
  variants: {
    isInsideField: {
      true: {
        container: 'field-error__container--is-inside-field',
        text: '',
      },
    },
  },
});

export const fieldErrorClassNames = { root };
