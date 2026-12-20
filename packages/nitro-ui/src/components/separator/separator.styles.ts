import { tv } from '../../helpers/external/utils';

// Mirrors src/components/separator/separator.styles.ts.
// `hairlineWidth()` resolves to 1pt on NitroUI; Separator sets thin sizes to one pixel (setDisplayScale).
const root = tv({
  base: 'separator__root',
  variants: {
    variant: { thin: '', thick: '' },
    orientation: { horizontal: '', vertical: 'separator__root--orientation-vertical' },
  },
  compoundVariants: (['thin', 'thick'] as const).flatMap((variant) =>
    (['horizontal', 'vertical'] as const).map((orientation) => ({
      variant,
      orientation,
      className: `separator__root--variant-${variant}--orientation-${orientation}`,
    })),
  ),
  defaultVariants: { variant: 'thin', orientation: 'horizontal' },
});

export const separatorClassNames = { root };
