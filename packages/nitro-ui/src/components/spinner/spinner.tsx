import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { AnimationCurve, Image, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import spinner from '../../assets/spinner.svg';
import { useMergedRef, useRotationLoop } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import {
  DEFAULT_ROTATION_DURATION,
  DEFAULT_ROTATION_SPEED,
  DISPLAY_NAME,
  SPINNER_COLOR_VARIABLES,
  SPINNER_SIZE_MAP,
} from './spinner.constants';
import { spinnerClassNames } from './spinner.styles';
import type {
  SpinnerContextValue,
  SpinnerIconProps,
  SpinnerIndicatorProps,
  SpinnerProps,
} from './spinner.types';

const SpinnerContext = createContext<SpinnerContextValue>({
  size: 'md',
  color: 'default',
  isLoading: true,
  isAllAnimationsDisabled: false,
});

export const useSpinner = () => useContext(SpinnerContext);

// --------------------------------------------------

/** heroui-native's SpinnerIcon: the same gradient arc, as a bundled SVG tinted by the image view. */
function SpinnerIcon({ width = 24, height = 24, color }: SpinnerIconProps) {
  return (
    <Image image={spinner} resizeMode="contain" layout={{ width, height }} style={{ tintColor: color }} />
  );
}

SpinnerIcon.displayName = DISPLAY_NAME.ICON;

// --------------------------------------------------

function SpinnerRoot({
  ref,
  children,
  size = 'md',
  color = 'default',
  isLoading = true,
  render,
  className,
  animation,
  ...rest
}: SpinnerProps) {
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);
  const isAllAnimationsDisabled = animation === 'disable-all';
  const fadesIn = animation !== false && animation !== 'disabled' && !isAllAnimationsDisabled;

  // heroui-native's default entering animation: FadeIn, 200 ms, ease out. It runs once, on mount,
  // as a native animation. NitroUI keeps no unmounted views, so there is no exiting fade.
  useLayoutEffect(() => {
    const root = view.current;
    if (!fadesIn || !root) return;
    root.opacity = 0;
    const animator = root.animate(0.2, AnimationCurve.EaseOut, () => {
      root.opacity = 1;
    });
    animator.startAnimation();
    return () => animator.stopAnimation();
    // Only on mount, like a Reanimated `entering` animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SpinnerContext.Provider value={{ size, color, isLoading, isAllAnimationsDisabled }}>
      <Render.View
        render={render}
        renderState={{ isLoading }}
        ref={mergedRef}
        className={spinnerClassNames.root({ size, className })}
        {...rest}
      >
        {children ?? <SpinnerIndicator />}
      </Render.View>
    </SpinnerContext.Provider>
  );
}

// --------------------------------------------------

function SpinnerIndicator({
  ref,
  children,
  className,
  iconProps,
  animation,
  isAnimatedStyleActive = true,
  render,
  ...rest
}: SpinnerIndicatorProps) {
  const { size, color, isLoading, isAllAnimationsDisabled } = useSpinner();
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);

  const themeColor = useCSSVariable(
    SPINNER_COLOR_VARIABLES[color as keyof typeof SPINNER_COLOR_VARIABLES] ?? SPINNER_COLOR_VARIABLES.default
  );
  const iconColor =
    iconProps?.color ??
    (color in SPINNER_COLOR_VARIABLES ? (typeof themeColor === 'string' ? themeColor : undefined) : color);
  const iconSize = SPINNER_SIZE_MAP[size];

  const speed =
    typeof animation === 'object' ? (animation.rotation?.speed ?? DEFAULT_ROTATION_SPEED) : DEFAULT_ROTATION_SPEED;
  const spins =
    isLoading && isAnimatedStyleActive && !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';

  useRotationLoop(view, { duration: DEFAULT_ROTATION_DURATION / speed, enabled: spins });

  if (!isLoading) {
    return null;
  }

  return (
    <Render.View render={render} ref={mergedRef} className={spinnerClassNames.indicator({ className })} {...rest}>
      {children ?? (
        <SpinnerIcon
          width={iconProps?.width ?? iconSize}
          height={iconProps?.height ?? iconSize}
          color={iconColor}
        />
      )}
    </Render.View>
  );
}

// --------------------------------------------------

SpinnerRoot.displayName = DISPLAY_NAME.ROOT;
SpinnerIndicator.displayName = DISPLAY_NAME.INDICATOR;

/**
 * Compound Spinner component with sub-components
 *
 * @component Spinner - Controls loading state, size and color. Renders a default indicator
 * when it has no children.
 *
 * @component Spinner.Indicator - Optional. Customizes the rotation speed and the icon, or
 * replaces the icon with its children.
 *
 * Props flow from Spinner to Indicator via context (size, color, isLoading).
 * The indicator only renders when isLoading is true.
 */
const CompoundSpinner = Object.assign(SpinnerRoot, {
  /** @optional Customize the rotation and the icon */
  Indicator: SpinnerIndicator,
});

export default CompoundSpinner;
