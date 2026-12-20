import { tv } from '../../helpers/external/utils';

// Mirrors src/components/text/text.styles.ts
const root = tv({
  base: 'text__root',
  variants: {
    type: {
      h1: 'text__root--type-h1',
      h2: 'text__root--type-h2',
      h3: 'text__root--type-h3',
      h4: 'text__root--type-h4',
      h5: 'text__root--type-h5',
      h6: 'text__root--type-h6',
      body: 'text__root--type-body',
      'body-sm': 'text__root--type-body-sm',
      'body-xs': 'text__root--type-body-xs',
      // overflow-hidden: NitroUI labels do not clip to their corner radius on their own.
      code: 'text__root--type-code overflow-hidden',
    },
    align: {
      start: 'text__root--align-start',
      center: 'text__root--align-center',
      end: 'text__root--align-end',
      justify: 'text__root--align-justify',
    },
    color: {
      default: 'text__root--color-default',
      muted: 'text__root--color-muted',
    },
    weight: {
      normal: 'text__root--weight-normal',
      medium: 'text__root--weight-medium',
      semibold: 'text__root--weight-semibold',
      bold: 'text__root--weight-bold',
    },
  },
  defaultVariants: { type: 'body', align: 'start', color: 'default' },
});

export const textClassNames = { root };
