import { View } from 'nitro-ui-renderer';
import { tv } from '../../helpers/cn';
import type { ViewProps } from '../../helpers/types';

export type SeparatorOrientation = 'horizontal' | 'vertical';
export type SeparatorVariant = 'thin' | 'thick';

export interface SeparatorProps extends Omit<ViewProps, 'children'> {
  variant?: SeparatorVariant;
  orientation?: SeparatorOrientation;
  /** Overrides the variant thickness, in points. */
  thickness?: number;
}

// Mirrors src/components/separator/separator.styles.ts.
// Note: `hairlineWidth()` resolves to 1 on NitroUI until it exposes the pixel ratio.
export const separatorClassNames = {
  root: tv({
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
  }),
};

export function Separator({ variant = 'thin', orientation = 'horizontal', thickness, className, layout, ...rest }: SeparatorProps) {
  const thicknessLayout =
    thickness === undefined ? undefined : orientation === 'horizontal' ? { height: thickness } : { width: thickness };
  return (
    <View
      className={separatorClassNames.root({ variant, orientation, className })}
      layout={thicknessLayout === undefined ? layout : { ...thicknessLayout, ...layout }}
      {...rest}
    />
  );
}
