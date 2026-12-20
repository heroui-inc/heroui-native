import { tv } from '../../helpers/external/utils';

// Mirrors src/components/avatar/avatar.styles.ts
const root = tv({
  base: 'avatar__root',
  variants: {
    variant: { default: 'avatar__root--variant-default', soft: '' },
    size: { sm: 'avatar__root--size-sm', md: 'avatar__root--size-md', lg: 'avatar__root--size-lg' },
    color: { accent: '', default: '', success: '', warning: '', danger: '' },
  },
  compoundVariants: (['accent', 'default', 'success', 'warning', 'danger'] as const).map((color) => ({
    variant: 'soft' as const,
    color,
    className: `avatar__root--variant-soft--color-${color}`,
  })),
  defaultVariants: { variant: 'default', size: 'md', color: 'accent' },
});

const background = tv({ base: 'avatar__background' });
const image = tv({ base: 'avatar__image' });

const fallback = tv({
  slots: {
    container: 'avatar__fallback-container',
    text: 'avatar__fallback-text',
  },
  variants: {
    size: {
      sm: { text: 'avatar__fallback-text--size-sm' },
      md: { text: 'avatar__fallback-text--size-md' },
      lg: { text: 'avatar__fallback-text--size-lg' },
    },
    color: {
      default: { text: 'avatar__fallback-text--color-default' },
      accent: { text: 'avatar__fallback-text--color-accent' },
      success: { text: 'avatar__fallback-text--color-success' },
      warning: { text: 'avatar__fallback-text--color-warning' },
      danger: { text: 'avatar__fallback-text--color-danger' },
    },
  },
  defaultVariants: { size: 'md', color: 'default' },
});

export const avatarClassNames = { root, background, image, fallback };
