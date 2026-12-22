import { createContext, useContext } from 'react';
import { useThemeShadow } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import { DISPLAY_NAME } from './surface.constants';
import { surfaceClassNames } from './surface.styles';
import type { SurfaceContextValue, SurfaceRootProps } from './surface.types';

// Undefined outside a Surface, so controls can tell whether they sit on one (useIsOnSurface).
const SurfaceContext = createContext<SurfaceContextValue | undefined>(undefined);

// --------------------------------------------------

function SurfaceRoot({ variant = 'default', render, className, style, children, ...rest }: SurfaceRootProps) {
  const surfaceShadow = useThemeShadow('surface');

  // The shadow is native, so `shadow-none` in className turns it off here.
  const hasShadow = variant !== 'transparent' && !(className ?? '').split(/\s+/).includes('shadow-none');

  return (
    <SurfaceContext.Provider value={{ variant }}>
      <Render.View
        render={render}
        className={surfaceClassNames.root({ variant, className })}
        style={{ cornerCurve: 'continuous', boxShadow: hasShadow ? surfaceShadow : undefined, ...style }}
        {...rest}
      >
        {children}
      </Render.View>
    </SurfaceContext.Provider>
  );
}

// --------------------------------------------------

SurfaceRoot.displayName = DISPLAY_NAME.SURFACE_ROOT;

export const useSurface = () => useContext(SurfaceContext);

const Surface = SurfaceRoot;

export default Surface;

/** True inside a Surface that isn't `transparent`, like heroui-native's useIsOnSurface. */
export const useIsOnSurface = () => {
  const surface = useContext(SurfaceContext);
  return surface !== undefined && surface.variant !== 'transparent';
};
