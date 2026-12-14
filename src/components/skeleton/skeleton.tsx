import React, { useCallback, useMemo, useState } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, { type CSSAnimationKeyframes } from 'react-native-reanimated';
import { useResolveClassNames, useUniwind } from 'uniwind';
import { useThemeColor } from '../../helpers/external/hooks';
import { colorKit } from '../../helpers/external/utils';
import { useIsRTL } from '../../helpers/internal/hooks';
import {
  useMotionLoop,
  useMotionPresence,
  useMotionRootDisabled,
  type MotionLoopAnimation,
} from '../../helpers/internal/motion';
import LinearGradientComponent from './linear-gradient';
import {
  DISPLAY_NAME,
  getPulseKeyframes,
  NO_PRESENCE,
  PULSE_LOOP,
  ROOT_PRESENCE,
  SHIMMER_LOOP,
} from './skeleton.constants';
import { skeletonClassNames, skeletonStyleSheet } from './skeleton.styles';
import type { SkeletonProps } from './skeleton.types';

// --------------------------------------------------

/** The highlight's default: a shade of the theme background */
function useDefaultHighlightColor() {
  const { theme } = useUniwind();
  const background = useThemeColor('background');

  return useMemo(
    () =>
      theme === 'dark'
        ? colorKit
            .setAlpha(colorKit.increaseBrightness(background, 10).hex(), 0.1)
            .hex()
        : colorKit
            .setAlpha(colorKit.decreaseBrightness(background, 10).hex(), 0.75)
            .hex(),
    [theme, background]
  );
}

/**
 * The shimmer: a highlight that sweeps across the screen, from just before
 * the skeleton's left edge to the screen's right edge (reversed in RTL).
 * Skeletons side by side share the screen as their track, so their
 * highlights line up. With motion off there is no sweep, and no highlight.
 */
const Shimmer: React.FC<{
  width: number;
  offset: number;
  animation: MotionLoopAnimation | undefined;
  highlightColor: string | undefined;
  highlightClassName: string | undefined;
  isAllAnimationsDisabled: boolean;
}> = ({
  width,
  offset,
  animation,
  highlightColor,
  highlightClassName,
  isAllAnimationsDisabled,
}) => {
  const isRTL = useIsRTL();
  const { width: screenWidth } = useWindowDimensions();
  const defaultHighlightColor = useDefaultHighlightColor();
  // A `bg-*` class is read and drawn as the highlight
  const classHighlightColor = (
    useResolveClassNames(highlightClassName ?? '') as ViewStyle
  ).backgroundColor as string | undefined;

  const keyframes = useMemo<CSSAnimationKeyframes>(() => {
    const before = -(width + offset);
    return {
      from: { transform: [{ translateX: isRTL ? screenWidth : before }] },
      to: { transform: [{ translateX: isRTL ? before : screenWidth }] },
    };
  }, [width, offset, screenWidth, isRTL]);

  const sweepStyle = useMotionLoop({
    animation,
    keyframes,
    defaults: SHIMMER_LOOP,
    isAllAnimationsDisabled,
  });

  const colors = useMemo(
    () => [
      'transparent',
      highlightColor ?? classHighlightColor ?? defaultHighlightColor,
      'transparent',
    ],
    [highlightColor, classHighlightColor, defaultHighlightColor]
  );

  if (!sweepStyle) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        skeletonStyleSheet.borderCurve,
        sweepStyle,
      ]}
    >
      <LinearGradientComponent colors={colors} />
    </Animated.View>
  );
};

// --------------------------------------------------

const Skeleton: React.FC<SkeletonProps> = (props) => {
  const {
    children,
    isLoading = true,
    variant = 'shimmer',
    animation,
    highlightColor,
    className,
    classNames,
    style,
    ...restProps
  } = props;

  const [layout, setLayout] = useState<{ width: number; x: number }>();

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);
  const ownAnimation = animation === 'disable-all' ? false : animation;

  /**
   * The top-level timing of `animation` times the loop, so the swap gets
   * only the presets passed in it, or its default fade.
   */
  const { entering, exiting } = useMotionPresence({
    animation:
      ownAnimation === false || ownAnimation === undefined
        ? ownAnimation
        : { entering: ownAnimation.entering, exiting: ownAnimation.exiting },
    defaults: variant === 'none' ? NO_PRESENCE : ROOT_PRESENCE,
    isAllAnimationsDisabled,
  });

  const rootClassName = skeletonClassNames.root({ className });

  /**
   * The pulse runs on the skeleton itself, so its layout classes (`flex-1`,
   * `absolute`, `self-*`) lay it out. It pulses from half the opacity of its
   * classes to all of it, so `opacity-80` dims the whole pulse.
   */
  const classOpacity = (
    useResolveClassNames(variant === 'pulse' ? rootClassName : '') as ViewStyle
  ).opacity;
  const pulseOpacity = typeof classOpacity === 'number' ? classOpacity : 1;
  const pulseKeyframes = useMemo(
    () => (variant === 'pulse' ? getPulseKeyframes(pulseOpacity) : undefined),
    [variant, pulseOpacity]
  );

  const pulseStyle = useMotionLoop({
    animation: ownAnimation,
    keyframes: pulseKeyframes,
    defaults: PULSE_LOOP,
    isAllAnimationsDisabled,
  });

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      // Measured once, like v1; a zero width (not laid out yet) measures again
      if (!layout || layout.width === 0) {
        const { width, x } = event.nativeEvent.layout;
        setLayout({ width, x });
      }
    },
    [layout]
  );

  if (!isLoading) {
    return (
      <Animated.View
        key="content"
        entering={entering}
        exiting={exiting}
        className={classNames?.content}
      >
        {children}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      key="skeleton"
      entering={entering}
      exiting={exiting}
      onLayout={handleLayout}
      style={[skeletonStyleSheet.borderCurve, style, pulseStyle]}
      className={rootClassName}
      {...restProps}
    >
      {variant === 'shimmer' && layout && layout.width > 0 ? (
        <Shimmer
          width={layout.width}
          offset={layout.x}
          animation={ownAnimation}
          highlightColor={highlightColor}
          highlightClassName={classNames?.highlight}
          isAllAnimationsDisabled={isAllAnimationsDisabled}
        />
      ) : null}
    </Animated.View>
  );
};

// --------------------------------------------------

Skeleton.displayName = DISPLAY_NAME.SKELETON;

/**
 * Skeleton component for displaying loading placeholders
 *
 * @component Skeleton - Loading placeholder with a shimmer or pulse loop.
 * Shows the skeleton while `isLoading` is true, otherwise its children, with
 * a fade as they swap. The loops are CSS keyframes timed by `animation`; the
 * pulse fades the skeleton between half its opacity and all of it, and the
 * shimmer runs on a layer inside it. Shape, size and layout are controlled
 * via className.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/skeleton
 */
export default Skeleton;
