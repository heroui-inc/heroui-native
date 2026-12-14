import { forwardRef, useMemo } from 'react';
import Animated from 'react-native-reanimated';
import { withUniwind } from 'uniwind';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  useMotionLoop,
  useMotionPresence,
  useMotionRootDisabled,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import {
  createContext,
  getElementWithDefault,
  toDataAttributes,
} from '../../helpers/internal/utils';
import * as ActivityIndicatorPrimitives from '../../primitives/activity-indicator';
import { SpinnerIcon } from './spinner-icon';
import {
  DISPLAY_NAME,
  INDICATOR_LOOP,
  ROOT_PRESENCE,
  SPIN_KEYFRAMES,
  SPINNER_SIZE_MAP,
} from './spinner.constants';
import { spinnerClassNames, spinnerStyleSheet } from './spinner.styles';
import type {
  SpinnerColor,
  SpinnerContextValue,
  SpinnerIndicatorProps,
  SpinnerProps,
} from './spinner.types';

const AnimatedRoot = Animated.createAnimatedComponent(
  ActivityIndicatorPrimitives.Root
);

const AnimatedIndicator = Animated.createAnimatedComponent(
  ActivityIndicatorPrimitives.Indicator
);

const [SpinnerProvider, useSpinnerContext] = createContext<SpinnerContextValue>(
  {
    name: 'SpinnerContext',
  }
);

const SpinnerRoot = forwardRef<ViewRef, SpinnerProps>((props, ref) => {
  const {
    children,
    size = 'md',
    color = 'default',
    isLoading = true,
    className,
    animation,
    ...restProps
  } = props;

  const rootClassName = spinnerClassNames.root({
    size,
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const { entering, exiting } = useMotionPresence({
    animation: animation === 'disable-all' ? false : animation,
    defaults: ROOT_PRESENCE,
    isAllAnimationsDisabled,
  });

  const indicatorElement = useMemo(
    () =>
      getElementWithDefault(
        children,
        DISPLAY_NAME.INDICATOR,
        <SpinnerIndicator />
      ),
    [children]
  );

  const contextValue = useMemo(
    () => ({
      size,
      color,
      isLoading,
    }),
    [size, color, isLoading]
  );

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <SpinnerProvider value={contextValue}>
        <AnimatedRoot
          ref={ref}
          entering={entering}
          exiting={exiting}
          isLoading={isLoading}
          className={rootClassName}
          {...restProps}
          {...toDataAttributes({ loading: isLoading })}
        >
          {children || indicatorElement}
        </AnimatedRoot>
      </SpinnerProvider>
    </AnimationSettingsProvider>
  );
});

/** The icon takes its color from a class (`colorClassName`) */
const StyledSpinnerIcon = withUniwind(SpinnerIcon);

/** The Spinner `color` values that are theme colors */
const THEME_COLORS: Record<SpinnerColor, true> = {
  default: true,
  success: true,
  warning: true,
  danger: true,
};

// --------------------------------------------------

const SpinnerIndicator = forwardRef<ViewRef, SpinnerIndicatorProps>(
  (props, ref) => {
    const { children, className, style, iconProps, animation, ...restProps } =
      props;

    const { size, color, isLoading } = useSpinnerContext();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const indicatorClassName = spinnerClassNames.indicator({
      className,
    });

    const iconSize = SPINNER_SIZE_MAP[size];

    // A theme color is a class; any other color string is the color itself
    const isThemeColor = color in THEME_COLORS;
    const iconColorClassName = spinnerClassNames.icon({
      color: isThemeColor ? (color as SpinnerColor) : undefined,
      className: iconProps?.colorClassName,
    });
    const iconColor = iconProps?.color ?? (isThemeColor ? undefined : color);

    /**
     * The turn runs on a view inside the indicator: while it runs, its
     * keyframes own `transform`, so a `scale-*` class on the indicator
     * still applies.
     */
    const spinStyle = useMotionLoop({
      animation,
      keyframes: SPIN_KEYFRAMES,
      defaults: INDICATOR_LOOP,
      isAllAnimationsDisabled,
    });

    if (!isLoading) {
      return null;
    }

    return (
      <AnimatedIndicator
        ref={ref}
        className={indicatorClassName}
        style={style}
        {...restProps}
      >
        <Animated.View style={[spinnerStyleSheet.spin, spinStyle]}>
          {children || (
            <StyledSpinnerIcon
              width={iconProps?.width}
              height={iconProps?.height}
              defaultSize={iconSize}
              className={iconProps?.className}
              color={iconColor}
              colorClassName={iconColorClassName}
            />
          )}
        </Animated.View>
      </AnimatedIndicator>
    );
  }
);

// --------------------------------------------------

SpinnerRoot.displayName = DISPLAY_NAME.ROOT;
SpinnerIndicator.displayName = DISPLAY_NAME.INDICATOR;

/**
 * Compound Spinner component with sub-components
 *
 * @component Spinner - Main container that controls loading state, size, and color.
 * Renders a default animated indicator if no children provided. Stays
 * mounted while `isLoading` is false and carries `data-loading`.
 *
 * @component Spinner.Indicator - Optional sub-component for the icon and its
 * turn. Accepts custom children to replace the default icon; they turn too.
 * The turn is a CSS keyframe loop timed by `animation`, on a view inside the
 * indicator, so classes on the indicator keep their transform and opacity.
 *
 * Props flow from Spinner to Indicator via context (size, color, isLoading).
 * The indicator only renders when isLoading is true.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/spinner
 */
const CompoundSpinner = Object.assign(SpinnerRoot, {
  /** @optional Customize animation configuration and icon appearance */
  Indicator: SpinnerIndicator,
});

export default CompoundSpinner;
