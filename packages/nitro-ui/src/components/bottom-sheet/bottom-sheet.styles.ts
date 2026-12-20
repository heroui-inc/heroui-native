import { tv } from '../../helpers/external/utils';

// Mirrors src/components/bottom-sheet/bottom-sheet.styles.ts
const content = tv({
  base: 'bottom-sheet__content',
  variants: {
    topInset: {
      default: '',
      grabber: 'bottom-sheet__content--top-inset-grabber',
      none: 'bottom-sheet__content--top-inset-none',
    },
    bottomInset: {
      default: '',
      none: 'bottom-sheet__content--bottom-inset-none',
    },
  },
  defaultVariants: { topInset: 'default', bottomInset: 'default' },
});

const header = tv({
  base: 'bottom-sheet__header',
  variants: {
    isSticky: { true: 'bottom-sheet__header--sticky' },
    topInset: { default: '', grabber: 'bottom-sheet__header--top-inset-grabber' },
  },
  defaultVariants: { isSticky: false, topInset: 'default' },
});

const body = tv({ base: '' });

const footer = tv({
  base: 'bottom-sheet__footer',
  variants: {
    isSticky: { true: 'bottom-sheet__footer--sticky' },
  },
  defaultVariants: { isSticky: false },
});

const label = tv({ base: 'bottom-sheet__label' });

const description = tv({ base: 'bottom-sheet__description' });

export const bottomSheetClassNames = { content, header, body, footer, label, description };
