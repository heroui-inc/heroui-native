import { useCallback, useRef } from 'react';
import { I18nManager } from 'react-native';
import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import { useCombinedAnimationDisabledState } from '../../helpers/internal/hooks';
import type { AnimationRootDisableAll } from '../../helpers/internal/types';
import {
  getAnimationState,
  getAnimationValueMergedConfig,
  getAnimationValueProperty,
  getIsAnimationDisabledValue,
} from '../../helpers/internal/utils';
import { DEFAULT_INDICATOR_SPRING_CONFIG } from './tabs.constants';
import type {
  ItemMeasurements,
  TabsIndicatorAnimation,
  TabsSeparatorAnimation,
} from './tabs.types';
import {
  getIndicatorTranslateX,
  getIsIndicatorAnchorMirrored,
  isIndicatorWaitingForListWidth,
} from './tabs.utils';

// --------------------------------------------------

/**
 * Animation hook for Tabs root component
 * Handles cascading animation disabled state to child components
 */
export function useTabsRootAnimation(options: {
  animation: AnimationRootDisableAll | undefined;
}) {
  const { animation } = options;

  const isAllAnimationsDisabled = useCombinedAnimationDisabledState(animation);

  return {
    isAllAnimationsDisabled,
  };
}

// --------------------------------------------------

/** Where the indicator should be, written from JS in one piece. */
type IndicatorTarget = {
  /** False until the selected trigger is measured (and placeable) */
  isVisible: boolean;
  /** False for the first placement: it appears in place, without motion */
  isAnimated: boolean;
  translateX: number;
  width: number;
  height: number;
};

const HIDDEN_TARGET: IndicatorTarget = {
  isVisible: false,
  isAnimated: false,
  translateX: 0,
  width: 0,
  height: 0,
};

type PropertyAnimation =
  | { type: 'spring'; config: WithSpringConfig }
  | { type: 'timing'; config: WithTimingConfig };

/** The configured animation of one indicator property (spring by default). */
function getPropertyAnimation(
  value:
    | { type: 'spring'; config?: WithSpringConfig }
    | { type: 'timing'; config?: WithTimingConfig }
    | undefined
): PropertyAnimation {
  if (value?.type === 'timing') {
    return { type: 'timing', config: value.config ?? { duration: 200 } };
  }
  return {
    type: 'spring',
    config: value?.config ?? DEFAULT_INDICATOR_SPRING_CONFIG,
  };
}

/**
 * Animation hook for Tabs Indicator component.
 *
 * The indicator never re-renders to move: `place` writes its target into
 * one shared value (position, size and visibility land in the same frame)
 * and the animated style springs or times towards it on the UI thread.
 * Callers invoke `place` from a store subscription, so selecting a tab or
 * re-measuring a trigger (rotation, font scale) costs no React render.
 */
export function useTabsIndicatorAnimation(options: {
  animation: TabsIndicatorAnimation | undefined;
}) {
  const { animation } = options;

  // Read from global animation context (always available in compound parts)
  const { isAllAnimationsDisabled } = useAnimationSettings();

  const { animationConfig, isAnimationDisabled } = getAnimationState(animation);

  // IMPORTANT: Use getIsAnimationDisabledValue to respect both own and parent states
  const isAnimationDisabledValue = getIsAnimationDisabledValue({
    isAnimationDisabled,
    isAllAnimationsDisabled,
  });

  // Primitives only in the worklet closure (no config objects from props).
  const width = getPropertyAnimation(animationConfig?.width);
  const height = getPropertyAnimation(animationConfig?.height);
  const translateX = getPropertyAnimation(animationConfig?.translateX);
  const widthType = width.type;
  const widthConfig = width.config;
  const heightType = height.type;
  const heightConfig = height.config;
  const translateXType = translateX.type;
  const translateXConfig = translateX.config;

  const target = useSharedValue<IndicatorTarget>(HIDDEN_TARGET);

  // JS-side mirror of "placed once": never read `target.value` on the JS
  // thread (that would synchronize with the UI thread).
  const isPlacedRef = useRef(false);

  // Only app-wide RTL moves the indicator's `left: 0` anchor to the right
  // edge; a soft direction does not (see `getIsIndicatorAnchorMirrored`).
  const isAnchorMirrored = getIsIndicatorAnchorMirrored(
    I18nManager.isRTL,
    I18nManager.doLeftAndRightSwapInRTL
  );

  /**
   * Moves the indicator to `measurements` (the selected trigger), or hides
   * it when the selected tab is not measured.
   */
  const place = useCallback(
    (measurements: ItemMeasurements | undefined, listWidth: number) => {
      if (!measurements) {
        isPlacedRef.current = false;
        target.value = HIDDEN_TARGET;
        return;
      }
      // Under app-wide RTL the offset depends on the list width: wait for
      // it instead of flashing the indicator at the wrong edge.
      if (
        !isPlacedRef.current &&
        isIndicatorWaitingForListWidth(isAnchorMirrored, listWidth)
      ) {
        return;
      }
      target.value = {
        isVisible: true,
        isAnimated: isPlacedRef.current && !isAnimationDisabledValue,
        translateX: getIndicatorTranslateX({
          isAnchorMirrored,
          listWidth,
          tabWidth: measurements.width,
          tabX: measurements.x,
        }),
        width: measurements.width,
        height: measurements.height,
      };
      isPlacedRef.current = true;
    },
    [target, isAnchorMirrored, isAnimationDisabledValue]
  );

  const rContainerStyle = useAnimatedStyle(() => {
    const next = target.value;

    if (!next.isVisible) {
      return {
        width: 0,
        height: 0,
        transform: [{ translateX: 0 }],
        opacity: 0,
      };
    }

    if (!next.isAnimated) {
      return {
        width: next.width,
        height: next.height,
        transform: [{ translateX: next.translateX }],
        opacity: 1,
      };
    }

    return {
      width:
        widthType === 'timing'
          ? withTiming(next.width, widthConfig as WithTimingConfig)
          : withSpring(next.width, widthConfig as WithSpringConfig),
      height:
        heightType === 'timing'
          ? withTiming(next.height, heightConfig as WithTimingConfig)
          : withSpring(next.height, heightConfig as WithSpringConfig),
      transform: [
        {
          translateX:
            translateXType === 'timing'
              ? withTiming(
                  next.translateX,
                  translateXConfig as WithTimingConfig
                )
              : withSpring(
                  next.translateX,
                  translateXConfig as WithSpringConfig
                ),
        },
      ],
      opacity: 1,
    };
  });

  return {
    rContainerStyle,
    place,
  };
}

// --------------------------------------------------

/**
 * Animation hook for Tabs Separator component
 * Handles opacity animation based on whether current tab value is between specified values
 */
export function useTabsSeparatorAnimation(options: {
  animation: TabsSeparatorAnimation | undefined;
  /** Whether the selected tab is one of the separator's `betweenValues` */
  isBetweenSelected: boolean;
  isAlwaysVisible: boolean;
}) {
  const { animation, isBetweenSelected, isAlwaysVisible } = options;

  // Read from global animation context (always available in compound parts)
  const { isAllAnimationsDisabled } = useAnimationSettings();

  const { animationConfig, isAnimationDisabled } = getAnimationState(animation);

  // IMPORTANT: Use getIsAnimationDisabledValue to respect both own and parent states
  const isAnimationDisabledValue = getIsAnimationDisabledValue({
    isAnimationDisabled,
    isAllAnimationsDisabled,
  });

  // Opacity animation configuration
  const opacityValue = getAnimationValueProperty({
    animationValue: animationConfig?.opacity,
    property: 'value',
    defaultValue: [0, 1] as [number, number],
  });
  const opacityTimingConfig = getAnimationValueMergedConfig({
    animationValue: animationConfig?.opacity,
    property: 'timingConfig',
    defaultValue: { duration: 200 },
  });

  const rContainerStyle = useAnimatedStyle(() => {
    // If always visible, return opacity 1
    if (isAlwaysVisible) {
      return {
        opacity: 1,
      };
    }

    // Hidden while one of the tabs it separates is selected
    const isVisible = !isBetweenSelected;
    const targetOpacity = isVisible ? opacityValue[1] : opacityValue[0];

    if (isAnimationDisabledValue) {
      return {
        opacity: targetOpacity,
      };
    }

    return {
      opacity: withTiming(targetOpacity, opacityTimingConfig),
    };
  });

  return {
    rContainerStyle,
  };
}
