import { useMemo } from 'react';
import {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import {
  animateTo,
  mergeMotion,
  pickMotion,
  toWorkletMotion,
  useMotionRootDisabled,
} from '../../helpers/internal/motion';
import { SHADOW_HIDE_MOTION } from './scroll-shadow.constants';
import type {
  ScrollShadowOrientation,
  ScrollShadowRootAnimation,
  ScrollShadowVisibility,
} from './scroll-shadow.types';

// --------------------------------------------------

/**
 * Animation hook for ScrollShadow root component
 * Handles cascading animation disabled state and all animation logic
 */
export function useScrollShadowRootAnimation(options: {
  animation: ScrollShadowRootAnimation | undefined;
  orientation: ScrollShadowOrientation;
  size: number;
  visibility: ScrollShadowVisibility;
  isEnabled: boolean;
}) {
  const { animation, orientation, size, visibility, isEnabled } = options;

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const isAnimationDisabledValue =
    isAllAnimationsDisabled || animation === false;

  // The fade when a shadow hides (scrolling drives the rest): the default
  // timing ← the top-level timing of `animation`
  const topLevel =
    typeof animation === 'object' ? pickMotion(animation) : undefined;
  const topLevelKey = topLevel ? JSON.stringify(topLevel) : '';
  const hideMotion = useMemo(
    () => toWorkletMotion(mergeMotion(SHADOW_HIDE_MOTION, topLevel)),
    // `topLevelKey` captures `topLevel`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topLevelKey]
  );

  const scrollOffset = useSharedValue(0);
  const contentSize = useSharedValue(0);
  const containerSize = useSharedValue(0);

  const localScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const offset =
        orientation === 'vertical'
          ? event.contentOffset.y
          : event.contentOffset.x;
      scrollOffset.set(offset);
    },
  });

  const hideShadow = () => {
    'worklet';
    return isAnimationDisabledValue ? 0 : animateTo(hideMotion, 0);
  };

  const topShadowOpacity = useDerivedValue(() => {
    if (!isEnabled) return hideShadow();
    if (visibility === 'none') return hideShadow();
    if (visibility === 'bottom' || visibility === 'right') return hideShadow();

    return interpolate(
      scrollOffset.get(),
      [0, size / 4],
      [0, 1],
      Extrapolation.CLAMP
    );
  });

  const bottomShadowOpacity = useDerivedValue(() => {
    if (!isEnabled) return hideShadow();
    if (visibility === 'none') return hideShadow();
    if (visibility === 'top' || visibility === 'left') return hideShadow();

    return interpolate(
      scrollOffset.get() + containerSize.get(),
      [contentSize.get() - size / 4, contentSize.get()],
      [1, 0],
      Extrapolation.CLAMP
    );
  });

  const topShadowStyle = useAnimatedStyle(() => ({
    opacity: topShadowOpacity.get(),
  }));

  const bottomShadowStyle = useAnimatedStyle(() => ({
    opacity: bottomShadowOpacity.get(),
  }));

  return {
    scrollOffset,
    contentSize,
    containerSize,
    localScrollHandler,
    topShadowStyle,
    bottomShadowStyle,
    isAllAnimationsDisabled,
  };
}
