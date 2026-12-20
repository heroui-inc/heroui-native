import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { useUniwind } from 'uniwind';
import { DISPLAY_NAME } from './surface.constants';
import { LIGHT_SURFACE_SHADOW, surfaceClassNames } from './surface.styles';
import type { SurfaceContextValue, SurfaceRootProps } from './surface.types';

// Undefined outside a Surface, so controls can tell whether they sit on one (useIsOnSurface).
const SurfaceContext = createContext<SurfaceContextValue | undefined>(undefined);

// --------------------------------------------------

function SurfaceRoot({ variant = 'default', className, style, children, ...rest }: SurfaceRootProps) {
  const { theme } = useUniwind();
  // The shadow is native (see LIGHT_SURFACE_SHADOW), so `shadow-none` in className turns it off here.
  const hasShadow =
    variant !== 'transparent' &&
    theme !== 'dark' &&
    !theme.endsWith('-dark') &&
    !(className ?? '').split(/\s+/).includes('shadow-none');
  return (
    <SurfaceContext.Provider value={{ variant }}>
      <View
        className={surfaceClassNames.root({ variant, className })}
        style={{ cornerCurve: 'continuous', boxShadow: hasShadow ? LIGHT_SURFACE_SHADOW : undefined, ...style }}
        {...rest}
      >
        {children}
      </View>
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
