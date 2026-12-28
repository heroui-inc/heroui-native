import type { ViewProps } from '../../helpers/internal/types';

export type SurfaceVariant = 'default' | 'secondary' | 'tertiary' | 'transparent';

export interface SurfaceRootProps extends ViewProps {
  variant?: SurfaceVariant;
}

/** @deprecated Use `SurfaceRootProps`, the heroui-native name. */
export type SurfaceProps = SurfaceRootProps;

export interface SurfaceContextValue {
  variant: SurfaceVariant;
}
