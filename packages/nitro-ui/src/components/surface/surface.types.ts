import type { ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderViewProps } from '../../primitives';

export type SurfaceVariant = 'default' | 'secondary' | 'tertiary' | 'transparent';

export interface SurfaceRootProps extends ViewProps {
  variant?: SurfaceVariant;
  /** Replaces the surface View with your element; it gets the surface's props. */
  render?: RenderProp<RenderViewProps>;
}

/** @deprecated Use `SurfaceRootProps`, the heroui-native name. */
export type SurfaceProps = SurfaceRootProps;

export interface SurfaceContextValue {
  variant: SurfaceVariant;
}
