import type { ViewProps } from '../../helpers/internal/types';

export type SeparatorOrientation = 'horizontal' | 'vertical';
export type SeparatorVariant = 'thin' | 'thick';

export interface SeparatorRootProps extends Omit<ViewProps, 'children'> {
  variant?: SeparatorVariant;
  orientation?: SeparatorOrientation;
  /** Overrides the variant thickness, in points. */
  thickness?: number;
}

/** @deprecated Use `SeparatorRootProps`, the heroui-native name. */
export type SeparatorProps = SeparatorRootProps;
