import { tv } from '../../helpers/external/utils';
import type { ChipColor, ChipVariant } from './chip.types';

const variants: ChipVariant[] = ['primary', 'secondary', 'tertiary', 'soft'];
const colors: ChipColor[] = ['accent', 'default', 'success', 'warning', 'danger'];
const noColorClasses = { accent: '', default: '', success: '', warning: '', danger: '' };

// Mirrors src/components/chip/chip.styles.ts (compound variants generated from the same BEM names).
const root = tv({
  base: 'chip__root',
  variants: {
    variant: {
      primary: '',
      secondary: 'chip__root--variant-secondary',
      tertiary: 'chip__root--variant-tertiary',
      soft: '',
    },
    size: { sm: 'chip__root--size-sm', md: 'chip__root--size-md', lg: 'chip__root--size-lg' },
    color: noColorClasses,
  },
  compoundVariants: (['primary', 'soft'] as const).flatMap((variant) =>
    colors.map((color) => ({ variant, color, className: `chip__root--variant-${variant}--color-${color}` })),
  ),
  defaultVariants: { size: 'md', variant: 'primary', color: 'accent' },
});

const label = tv({
  base: 'chip__label',
  variants: {
    variant: { primary: '', secondary: '', tertiary: '', soft: '' },
    size: { sm: 'chip__label--size-sm', md: 'chip__label--size-md', lg: 'chip__label--size-lg' },
    color: noColorClasses,
  },
  compoundVariants: variants.flatMap((variant) =>
    colors.map((color) => ({ variant, color, className: `chip__label--variant-${variant}--color-${color}` })),
  ),
  defaultVariants: { size: 'md', variant: 'primary', color: 'accent' },
});

export const chipClassNames = { root, label };
