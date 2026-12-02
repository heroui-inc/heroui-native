import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { useUniwind } from 'uniwind';
import { tv } from '../../helpers/cn';
import type { ViewProps } from '../../helpers/types';

export type SurfaceVariant = 'default' | 'secondary' | 'tertiary' | 'transparent';

export interface SurfaceProps extends ViewProps {
  variant?: SurfaceVariant;
}

// Mirrors src/components/surface/surface.styles.ts
export const surfaceClassNames = {
  root: tv({
    base: 'surface__root',
    variants: {
      variant: {
        default: 'surface__root--variant-default',
        secondary: 'surface__root--variant-secondary',
        tertiary: 'surface__root--variant-tertiary',
        transparent: 'surface__root--variant-transparent',
      },
    },
    defaultVariants: { variant: 'default' },
  }),
};

// Uniwind's NitroUI bridge drops `box-shadow`, so `--surface-shadow` (light only) is applied natively.
const lightSurfaceShadow: NonNullable<NonNullable<ViewProps['style']>['boxShadow']> = [
  { offsetX: 0, offsetY: 2, blurRadius: 4, color: 'rgba(0, 0, 0, 0.04)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(0, 0, 0, 0.06)' },
  { offsetX: 0, offsetY: 0, blurRadius: 1, color: 'rgba(0, 0, 0, 0.06)' },
];

const SurfaceContext = createContext<{ variant: SurfaceVariant }>({ variant: 'default' });
export const useSurface = () => useContext(SurfaceContext);

export function Surface({ variant = 'default', className, style, children, ...rest }: SurfaceProps) {
  const { theme } = useUniwind();
  const hasShadow = variant !== 'transparent' && theme !== 'dark';
  return (
    <SurfaceContext.Provider value={{ variant }}>
      <View
        className={surfaceClassNames.root({ variant, className })}
        style={{ cornerCurve: 'continuous', boxShadow: hasShadow ? lightSurfaceShadow : undefined, ...style }}
        {...rest}
      >
        {children}
      </View>
    </SurfaceContext.Provider>
  );
}
