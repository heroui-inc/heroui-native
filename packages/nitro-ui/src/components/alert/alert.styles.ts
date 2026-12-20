import { tv } from '../../helpers/external/utils';

// Mirrors src/components/alert/alert.styles.ts
const root = tv({ base: 'alert__root' });
const background = tv({ base: 'alert__background' });
const indicator = tv({ base: 'alert__indicator' });
const content = tv({ base: 'alert__content' });
const title = tv({
  base: 'alert__title',
  variants: {
    status: {
      default: 'alert__title--status-default',
      accent: 'alert__title--status-accent',
      success: 'alert__title--status-success',
      warning: 'alert__title--status-warning',
      danger: 'alert__title--status-danger',
    },
  },
  defaultVariants: { status: 'default' },
});
const description = tv({ base: 'alert__description' });

export const alertClassNames = { root, background, indicator, content, title, description };
