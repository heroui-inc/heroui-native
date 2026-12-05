import { useEffect } from 'react';
import type { ViewStyle } from 'react-native';
import {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import { useCombinedAnimationDisabledState } from '../../helpers/internal/hooks';
import {
  getAnimationState,
  getAnimationValueMergedConfig,
  getAnimationValueProperty,
  getIsAnimationDisabledValue,
  getRootAnimationState,
} from '../../helpers/internal/utils';
import {
  ACCORDION_LAYOUT_TRANSITION,
  DEFAULT_CONTENT_ENTERING,
  DEFAULT_CONTENT_EXITING,
  INDICATOR_SPRING_CONFIG,
  INDICATOR_TRANSITION_DURATION,
  INDICATOR_TRANSITION_EASING,
} from './accordion.constants';
import type {
  AccordionContentAnimation,
  AccordionIndicatorAnimation,
  AccordionRootAnimation,
} from './accordion.types';

// --------------------------------------------------

/**
 * Animation hook for Accordion root component
 * Handles layout transition configuration and provides context for child components
 */
export function useAccordionRootAnimation(options: {
  animation: AccordionRootAnimation | undefined;
}) {
  const { animation } = options;

  const isAllAnimationsDisabled = useCombinedAnimationDisabledState(animation);

  const { animationConfig, isAnimationDisabled } =
    getRootAnimationState(animation);

  const isAnimationDisabledValue = getIsAnimationDisabledValue({
    isAnimationDisabled,
    isAllAnimationsDisabled,
  });

  // Layout transition animation
  const layoutTransitionValue = getAnimationValueProperty({
    animationValue: animationConfig?.layout,
    property: 'value',
    defaultValue: ACCORDION_LAYOUT_TRANSITION,
  });

  return {
    layoutTransition: isAnimationDisabledValue
      ? undefined
      : layoutTransitionValue,
    isAllAnimationsDisabled,
  };
}

// --------------------------------------------------

/**
 * Resolved animation settings of an Accordion.Indicator.
 */
export type AccordionIndicatorAnimationSettings = {
  isAnimationDisabled: boolean;
  /** Rotation in degrees: [collapsed, expanded] */
  rotation: [number, number];
  /**
   * Set when the caller passed `rotation.springConfig`: the indicator then
   * animates with a shared-value spring. Otherwise it uses a CSS transition,
   * which measured faster (no shared value or worklet per indicator).
   */
  springConfig: WithSpringConfig | undefined;
};

/**
 * Resolves the Indicator animation settings from its `animation` prop and
 * the Accordion's animation settings.
 */
export function useAccordionIndicatorSettings(options: {
  animation: AccordionIndicatorAnimation | undefined;
}): AccordionIndicatorAnimationSettings {
  const { animation } = options;

  // Read from global animation context (always available in compound parts)
  const { isAllAnimationsDisabled } = useAnimationSettings();

  const { animationConfig, isAnimationDisabled } = getAnimationState(animation);

  const rotationValue = getAnimationValueProperty({
    animationValue: animationConfig?.rotation,
    property: 'value',
    defaultValue: [0, -180] as [number, number],
  });

  const rotationConfig = animationConfig?.rotation;
  const hasSpringConfig =
    typeof rotationConfig === 'object' &&
    rotationConfig !== null &&
    'springConfig' in rotationConfig &&
    rotationConfig.springConfig !== undefined;

  return {
    isAnimationDisabled: getIsAnimationDisabledValue({
      isAnimationDisabled,
      isAllAnimationsDisabled,
    }),
    rotation: rotationValue,
    springConfig: hasSpringConfig
      ? getAnimationValueMergedConfig({
          animationValue: rotationConfig,
          property: 'springConfig',
          defaultValue: INDICATOR_SPRING_CONFIG,
        })
      : undefined,
  };
}

/**
 * Default Indicator animation: a CSS transition of the rotation. Plain style
 * props: no shared value, effect or worklet per indicator.
 */
export function getAccordionIndicatorTransitionStyle(
  settings: AccordionIndicatorAnimationSettings,
  isExpanded: boolean
): ViewStyle {
  const rotate = `${isExpanded ? settings.rotation[1] : settings.rotation[0]}deg`;
  if (settings.isAnimationDisabled) {
    return { transform: [{ rotate }] };
  }
  return {
    transform: [{ rotate }],
    transitionProperty: 'transform',
    transitionDuration: INDICATOR_TRANSITION_DURATION,
    transitionTimingFunction: INDICATOR_TRANSITION_EASING,
  } as ViewStyle;
}

/**
 * Opt-in Indicator animation for a custom `rotation.springConfig`: a
 * shared-value spring (CSS transitions have no spring physics).
 */
export function useAccordionIndicatorSpringStyle(
  settings: AccordionIndicatorAnimationSettings,
  isExpanded: boolean
) {
  const {
    isAnimationDisabled,
    rotation: rotationValue,
    springConfig,
  } = settings;

  const rotation = useSharedValue(isExpanded ? 1 : 0);

  useEffect(() => {
    if (isAnimationDisabled || springConfig === undefined) {
      rotation.set(isExpanded ? 1 : 0);
    } else {
      rotation.set(withSpring(isExpanded ? 1 : 0, springConfig));
    }
  }, [isExpanded, isAnimationDisabled, rotation, springConfig]);

  return useAnimatedStyle(() => {
    return {
      transform: [
        {
          rotate:
            interpolate(
              rotation.get(),
              [0, 1],
              [rotationValue[0], rotationValue[1]]
            ) + 'deg',
        },
      ],
    };
  });
}

// --------------------------------------------------

/**
 * Animation hook for Accordion Content component
 * Handles entering and exiting animations
 */
export function useAccordionContentAnimation(options: {
  animation: AccordionContentAnimation | undefined;
}) {
  const { animation } = options;

  // Read from global animation context (always available in compound parts)
  const { isAllAnimationsDisabled } = useAnimationSettings();

  const { animationConfig, isAnimationDisabled } = getAnimationState(animation);

  const isAnimationDisabledValue = getIsAnimationDisabledValue({
    isAnimationDisabled,
    isAllAnimationsDisabled,
  });

  // Entering animation
  const enteringValue = getAnimationValueProperty({
    animationValue: animationConfig?.entering,
    property: 'value',
    defaultValue: DEFAULT_CONTENT_ENTERING,
  });

  // Exiting animation
  const exitingValue = getAnimationValueProperty({
    animationValue: animationConfig?.exiting,
    property: 'value',
    defaultValue: DEFAULT_CONTENT_EXITING,
  });

  return {
    entering: isAnimationDisabledValue ? undefined : enteringValue,
    exiting: isAnimationDisabledValue ? undefined : exitingValue,
  };
}
